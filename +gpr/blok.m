function G = blok(G, A, ilerleme)
% 3B blok işlemlerini gridlenmiş veriye sırayla uygular.
K = gpr.adimlar3();  id = cellfun(@(a) a.id,K,'uni',0);  A = gpr.hucre(A);
wb = get(0,'DefaultFigureVisible');  set(0,'DefaultFigureVisible','off');  c = onCleanup(@() set(0,'DefaultFigureVisible',wb));
for i = 1:numel(A)
    a = A{i};  if ~gpr.al(a,'acik',true), continue, end
    k = K{strcmp(id,a.id)};  p = struct();
    for q = [k.par{:}], v = q.v;  if isfield(a,'par') && isfield(a.par,q.k), v = double(a.par.(q.k)); end, p.(q.k) = v; end
    ilerleme((i-1)/numel(A),k.ad);  nh = nnz(~isnan(G.data(:,:,min(10,end))));  nt = numel(G.t);  dt = G.t(2)-G.t(1);
    if G.birim == "m" && ismember(a.id,{'mig3'}), gpr.hata('gpr:adim','%s needs a time axis; the data is already in depth.',k.ad); end
    switch a.id
        case 'idw',      G.data = idw3dblock(G.data,G.x,G.y,p.r,p.p);
        case 'dogrusal', G.data = linearInterpolation_3Dcube(G.data,G.x,G.y,p.radius);
        case 'mig3'
            if nh*nt > 4e6, gpr.hata('gpr:adim','The grid is too large for 3D migration (%d filled traces). Use a larger cell or a shorter time window.',nh); end
            d = G.data;  bos = all(isnan(d),3);  s = d(:,:,min(10,end));  s(~bos & s==0) = eps;  d(:,:,min(10,end)) = s;
            d(repmat(~bos,1,1,nt) & isnan(d)) = 0;
            [m,z] = isochrone_mig_3d_varV(d,G.x,G.y,G.t,p.v,G.t,p.aperture,p.interp,0);
            m(repmat(bos,1,1,size(m,3))) = NaN;  son = find(any(any(~isnan(m),1),2),1,'last');
            G.data = m(:,:,1:son);  G.t = reshape(abs(z(1:son)),1,[]);  G.birim = "m";  G.kot = 0;
        case 'zarf',     G.data = envelope(G.data);
        case 'uyum',     G.data = coherence(G.data,G.t,p.nwavelength);
        case 'semb'
            if numel(G.data) > 3e6, gpr.hata('gpr:adim','Semblance smoothing would take too long on this grid (%.1f million cells). Use a larger cell.',numel(G.data)/1e6); end
            b = isnan(G.data);  G.data = semblanceSmoothing(G.data,dt,round(p.sembwin),p.dtmin,p.dtmax,p.dtinc,p.sembexp,p.sembflag,p.qbal,p.qclip);  G.data(b) = NaN;
        case 'norm3',    b = isnan(G.data);  G.data = normalize3d(G.data,p.qclip);  G.data(b) = NaN;
        otherwise, gpr.hata('gpr:adim','Unknown 3D step: %s',a.id);
    end
end
delete(findall(0,'type','figure','Tag','TMWWaitbar'));
end
