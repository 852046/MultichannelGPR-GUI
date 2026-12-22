function G = gridle(L, dx, o)
% Profilleri ortak gride toplar; Radargrams2bins.m ile aynı hücreleme.
% L: hücre dizisi, her biri d, t, gc.  o: dondur (en küçük alan için), kenar (m)
if nargin < 3, o = struct(); end
kenar = gpr.al(o,'kenar',0);
gc = cell2mat(cellfun(@(s) s.gc(:,1:2), L(:), 'uni',0));  ham = gc;
n  = min(cellfun(@(s) numel(s.t), L));
z  = cell2mat(cellfun(@(s) yuk(s.gc), L(:), 'uni',0));
tr = cell2mat(cellfun(@(s) s.d(1:n,:), L(:)', 'uni',0));
aci = 0;
if gpr.al(o,'dondur',0)
    R = @(a) [cosd(a) -sind(a); sind(a) cosd(a)];  al = -45:5:45;
    A = arrayfun(@(a) prod(max(gc*R(a),[],1)-min(gc*R(a),[],1)), al);
    aci = al(find(A==min(A),1));  gc = gc*R(aci);
    gc = gc - floor(min(gc,[],1));
end
i = [find(gc(:,1)==min(gc(:,1)));find(gc(:,1)==max(gc(:,1)));find(gc(:,2)==min(gc(:,2)));find(gc(:,2)==max(gc(:,2)))];
ct = [gc(i,:) ham(i,:)];
[x,y] = meshgrid(floor(min(gc(:,1)))-kenar:dx:ceil(max(gc(:,1)))+kenar, floor(min(gc(:,2)))-kenar:dx:ceil(max(gc(:,2)))+kenar);
if min(size(x)) < 2, gpr.hata('gpr:grid','A grid needs at least two parallel profiles.'); end
if numel(x)*n > 1.2e8, gpr.hata('gpr:grid','The grid is too large (%.0f million cells). Use a larger cell.',numel(x)*n/1e6); end
xk = x(1,1)-dx/2:dx:x(1,end)+dx/2;  yk = y(1,1)-dx/2:dx:y(end,1)+dx/2;
data = NaN([size(x) n]);
for k = 1:n, data(:,:,k) = bindata2(tr(k,:), gc(:,1)', gc(:,2)', xk, yk); end
say = histcounts2(gc(:,2), gc(:,1), yk, xk);
G = struct('data',data,'x',x,'y',y,'t',L{1}.t(1:n),'birim',L{1}.birim,'kot',L{1}.kot,'dx',dx,'say',say,'gc',gc,'aci',aci,'ct',ct,'z',[]);
z(isnan(z)) = 0;  dolu = any(~isnan(data),3);
if any(z ~= z(1)) && size(unique(round(gc,4),'rows'),1) > 3
    F = scatteredInterpolant(gc(:,1),gc(:,2),z,'linear','nearest');  G.z = F(x,y);
else, G.z = z(1)+0*x; end
G.z(~dolu) = NaN;
end
function z = yuk(g), if size(g,2) > 2, z = g(:,3); else, z = zeros(size(g,1),1); end, end
