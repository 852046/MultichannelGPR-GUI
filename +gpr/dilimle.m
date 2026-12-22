function D = dilimle(G, aralik, o, ilerleme)
% Gridlenmiş veriden zaman ya da derinlik dilimleri; make_Timeslices.m ile aynı hesap.
% o: dx_tsl, method (1 mutlak toplam, 2 RMS, 3 genlik, 4 mutlak genlik), nn_radius,
%    griding (1 doğrusal, 2 IDW), radius, power, normTsl, followTopo, kk (aci, acilim)
if nargin < 4, ilerleme = @(varargin) []; end
yakin = gpr.al(o,'nn_radius',1);  yaricap = gpr.al(o,'radius',4);  us = gpr.al(o,'power',2);  dx = o.dx_tsl;
if dx > G.dx+1e-9, gpr.hata('gpr:dilim','The slice cell cannot be larger than the grid cell (%.2f m).',G.dx); end
[X,Y] = meshgrid(G.x(1):dx:G.x(end), G.y(1):dx:G.y(end));
n = size(aralik,1);  ham = cell(1,n);  dt = abs(G.t(2)-G.t(1));  dsl = G.birim == "m";
for i = 1:n
    if o.method < 3, s = find(G.t >= aralik(i,1) & G.t < aralik(i,2));
    else, s = find(aralik(i,1)-dt/2 <= G.t & aralik(i,1)+dt/2 >= G.t,1); end
    if isempty(s), gpr.hata('gpr:dilim','There is no data between %.2f and %.2f.',aralik(i,:)); end
    if gpr.al(o,'followTopo',0) && dsl, q = topoKes(G,s,dt); else, q = G.data(:,:,s); end
    switch o.method
        case 1, ham{i} = sum(abs(q),3);
        case 2, ham{i} = sqrt(sum(abs(q).^2,3)./numel(s));
        case 3, ham{i} = q;
        case 4, ham{i} = abs(q);
    end
    ilerleme(.4*i/n,gpr.T('Collecting slices'));
end
if dsl, maske = cellfun(@(q) ~isnan(q),ham,'uni',0);                    % derinlikte her dilimin maskesi ayrı
else,   maske = repmat({any(~isnan(cat(3,ham{:})),3)},1,n); end
D = struct('x',X(1,:),'y',Y(:,1)','aralik',aralik,'ham',{ham},'dilim',{cell(1,n)},'birim',G.birim,'kot',G.kot,'dx',dx);
once = [];
for i = 1:n
    if isempty(once) || ~isequal(once,maske{i})
        once = maske{i};  uz = chamfer_DT(double(~once));                % en yakın dolu hücreye uzaklık (hücre)
        uzi = griddata(G.x(:),G.y(:),uz(:),X,Y);  uzi(isnan(uzi)) = 2*yakin;  hazir = [];
    end
    v = ~isnan(ham{i});
    if gpr.al(o,'griding',2) == 1
        if nnz(v) < 3, q = NaN(size(X)); else, q = griddata(G.x(v),G.y(v),ham{i}(v),X,Y); if isempty(q), q = NaN(size(X)); end, end
    else
        if abs(G.dx-dx) > 1e-9
            q = bindata2(ham{i}(v),G.x(v),G.y(v),linspace(X(1)-dx/2,X(end)+dx/2,size(X,2)+1),linspace(Y(1)-dx/2,Y(end)+dx/2,size(X,1)+1));  E = uzi;
        else, q = ham{i};  E = uz; end
        u = ~isnan(q);
        if isempty(hazir) || ~isequal(hazir.u,u)                         % idw2d_tsl.m'nin matrisli hali
            hazir = struct('u',u,'ic',find(E <= yaricap & ~u),'W',{{}});  xb = X(u)';  yb = Y(u)';
            for b = 1:2000:numel(hazir.ic)
                j = hazir.ic(b:min(b+1999,end));  r = hypot(X(j)-xb, Y(j)-yb);  w = r.^-us;  w(r > yaricap) = 0;
                hazir.W{end+1} = sparse(w./sum(w,2));
            end
        end
        if ~isempty(hazir.ic), q(hazir.ic) = cell2mat(cellfun(@(W) W*q(u),hazir.W(:),'uni',0)); end
    end
    q(uzi > yakin) = NaN;
    if isfield(o,'kk') && isstruct(o.kk) && gpr.al(o.kk,'acik',false)
        m = isnan(q);  q = kk_pieslicefilter(q,X,Y,dx,o.kk.aci,o.kk.acilim,0,3,'');  q(m) = NaN;
    end
    if gpr.al(o,'normTsl',0), q = q-min(q(:));  q = q./max(q(:)); end
    D.dilim{i} = q;  ilerleme(.4+.6*i/n,gpr.T('Interpolating'));
end
end

function q = topoKes(G, s, dt)
% make_Timeslices.m'deki followTopo: dilim, yüzeye koşut derinlikte alınır.
[ny,nx,nt] = size(G.data);  q = NaN(ny,nx,numel(s));  kot = G.kot;  if isnan(kot), kot = max(G.z(:)); end
for a = 1:ny
    for b = 1:nx
        z = G.z(a,b);  if isnan(z), continue, end
        i = round((kot-z)/dt)+s;  c = i >= 1 & i <= nt;  if ~any(c), continue, end
        w = NaN(1,numel(s));  w(c) = G.data(a,b,i(c));  g = find(~isnan(w));
        if isempty(g), continue, end
        w(1:g(1)) = w(g(1));  w(g(end):end) = w(g(end));  q(a,b,:) = w;
    end
end
end
