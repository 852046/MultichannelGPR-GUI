function P = ornek()
% Yapay deneme verisi: 0.25 m aralıkla 13 profil. Gömülü: çapraz bir boru,
% iki blok, bir taş duvar, dalgalı bir tabaka sınırı. v = 0.10 m/ns, 500 MHz.
rng(7);  dt = .2;  ns = 400;  t = (0:ns-1)*dt;  x = 0:.05:24;  nx = numel(x);  v = .1;  f = .5;
rick = @(u) (1-2*(pi*f*u).^2).*exp(-(pi*f*u).^2);
P = struct('ad',{},'d',{},'t',{},'x',{},'gc',{},'birim',{},'olu',{},'sivri',{},'cevrildi',{},'baslik',{},'anten',{},'grup',{},'kanal',{},'konumsuz',{});
for k = 1:13
    y = (k-1)*.25;  t0 = 6;  d = zeros(ns,nx);
    d = d + 9000*rick(t'-t0-1) - 6500*rick(t'-t0-3) + 700*sin(2*pi*.11*t').*exp(-t'/28).*(t'>t0+.5);   % doğrudan dalga, yatay çınlama
    xb = 4+1.6*y;  zb = .62;                                     % çapraz boru
    d = d + kir(xb,zb,2600);
    for b = [9 1.0 .95 1500; 13.2 2.2 .8 1900]'                  % bloklar
        u = hypot(0,y-b(2));  if u < .9, d = d + kir(b(1),hypot(b(3),u),b(4)*(1-u/1.2)); end
    end
    if y > .6 && y < 2.4, for q = 17.2:.12:18.6, d = d + kir(q,.55+.03*sin(9*q),420); end, end   % duvar
    z = 1.55+.12*sin(x/3+y)+.06*sin(x*1.3);  d = d + 900*rick(t'-t0-2*z/v).*exp(-.1);
    d = d.*exp(-.018*max(t'-t0,0)) + 14*randn(ns,nx) + 40*randn(1,nx) + 60;                       % soğurma, gürültü, kayma
    s = randi(ns*nx,1,25);  d(s) = d(s)+5000*sign(randn(1,25));  olu = [];
    if mod(k,4)==0, olu = randi([20 nx-20],1,2);  d(:,olu) = 0; end
    e = d-medfilt(d,3);
    P(k) = struct('ad',sprintf('example_%02d',k),'d',round(d),'t',t,'x',x,'gc',[x' y+0*x' 0*x'],'birim',"ns",'olu',sort(olu), ...
        'sivri',nnz(abs(e(120:end,:))>2000),'cevrildi',false,'baslik',struct('Source','Synthetic example','ANTENNAS','500 MHz'),'anten',500,'grup',k,'kanal',1,'konumsuz',false);
end
    function g = kir(x0,z0,a)
        r = hypot(x-x0,z0);  g = a*rick(t'-t0-2*r/v).*(z0./r).^1.5;
    end
end
