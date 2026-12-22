function h = hizUydur(S, x0, t0, yari)
% Tıklanan tepe çevresinde benzerliği (semblance) en büyük yapan
% kırınım hiperbolünü arar:  t(x) = 2*sqrt((t0/2)^2 + ((x-x0)/v)^2)
V  = 0.05:0.001:0.17;
dt = S.t(2)-S.t(1);  dx = median(diff(S.x));
T0 = t0 + (-6:6)*dt;             T0 = T0(T0 > dt);
X0 = x0 + (-0.2:dx:0.2);
w  = -3:3;  ns = numel(S.t);
h  = struct('x0',x0,'t0',t0,'v',NaN,'uyum',-1,'sinirda',false,'aralik',[NaN NaN]);
enc = zeros(numel(V),1);
d  = S.d;  d(isnan(d)) = 0;
for xx = X0
    iz = find(abs(S.x-xx) <= yari);
    if numel(iz) < 7, continue, end
    r2 = (S.x(iz)-xx).^2;
    for tt = T0
        tau = 2*sqrt((tt/2)^2 + r2./(V'.^2));               % hız x iz
        ust = zeros(numel(V),1);  alt = ust;  nn = ust;
        for j = w
            s  = tau/dt + 1 + j;  s0 = floor(s);  f = s - s0;
            ok = s0 >= 1 & s0 < ns;  s0(~ok) = 1;
            i1 = s0 + (iz-1)*ns;
            a  = ((1-f).*d(i1) + f.*d(i1+1)).*ok;
            ust = ust + sum(a,2).^2;  alt = alt + sum(a.^2,2);  nn = max(nn,sum(ok,2));
        end
        c = ust./(alt.*nn + eps);
        c(nn < 0.7*numel(iz)) = 0;
        enc = max(enc,c);
        [m,i] = max(c);
        if m > h.uyum
            h = struct('x0',xx,'t0',tt,'v',V(i),'uyum',m,'sinirda',i==1||i==numel(V),'aralik',[NaN NaN]);
        end
    end
end
if isnan(h.v), gpr.hata('gpr:hiz','There are not enough traces for a fit at this point.'); end
h.aralik = V([find(enc >= 0.95*h.uyum,1) find(enc >= 0.95*h.uyum,1,'last')]);   % uyumun %95'ini koruyan hızlar
end
