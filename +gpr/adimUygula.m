function S = adimUygula(S, a, bag)
% Tek işlem adımını MultichannelGPR fonksiyonlarıyla uygular.
% S: d (örnek x iz), t (satır, ns ya da m), x (m), gc (koordinat), birim
% bag: isteğe bağlı bağlam; grup (kanal hizalama), k (profil sırası)
if ~a.acik, return, end
if nargin < 3, bag = struct(); end
dt = S.t(2)-S.t(1);  p = a.par;
if S.birim == "m" && ismember(a.id,{'t0shift','t0correction','bandpass','spectralWhitening','sphericalDivergence', ...
        'attenuationCorrection','migration','topomigration','makeAmpSpec','channelshift'})
    dur('This step needs a time axis; move it above the migration.');
end
switch a.id
    case 'izOnarim',        S.d = traceInterpolation(S.d, p.alt, p.ust);
    case 'medfilt',         S.d = medfilt(S.d, tek(p.numsamp));
    case 'medfilt_x',       S.d = medfilt_x(S.d, S.t, tek(p.numsamp_x), p.tstart_x);
    case 'DCremoval',       S.d = DCremoval(S.d, S.t);
    case 't0shift'
        if p.t0s >= S.t(end), dur('t0 (%.1f ns) is larger than the record length.',p.t0s); end
        if round(p.t0s/dt) >= 1, S.d = t0shift(S.d, p.t0s, dt); end
    case 't0correction'
        if mod(size(S.d,1),2), dur('Needs an even number of samples; move it above the time window cut.'); end
        if p.t0 >= S.t(end), dur('t0 (%.1f ns) is larger than the record length.',p.t0); end
        canli = any(S.d ~= 0,1) & all(isfinite(S.d),1);                 % boş izde özgün işlev dizinin dışına taşar; onlar olduğu gibi kalır
        if any(canli), S.d(:,canli) = t0correction(S.d(:,canli), S.d(:,find(canli,1)), max(p.t0,dt), dt); end
    case 't0Threshold',     S.d = t0corr_thresh(S.d, p.threshold);
    case 'channelshift'
        if ~isfield(bag,'grup') || isempty(bag.grup), dur('This data has one channel; channel alignment is for multichannel records.'); end
        [G,sira] = bag.grup();  G = channelshift(G, round(p.maxshift));  S.d = G{sira};
    case 'cutTWT'
        if p.cutT < S.t(end), [S.d,S.t] = cutTWT(S.d, S.t, p.cutT); end
    case 'reduceNumberOfSamples'
        n = p.n;  if n > 1, n = round(n); end
        if numel(S.t)/n < 8, dur('Too few samples would remain; use a smaller n.'); end
        [S.d,S.t] = reduceNumberOfSamples(S.d, S.t, n);
    case 'bandpass',        bant(p.fstart,p.fend);  S.d = bandpass_gpr(S.d, dt, p.fstart, p.fend);
    case 'spectralWhitening'
        bant(p.fmin,p.fmax);  n = size(S.d,1);
        d = spectralWhitening(S.d, dt, p.fmin, p.fmax, p.alpha);  S.d = d(1:n,:);
    case 'makeAmpSpec'      % veri değişmez
    case 'removeMeanTrace'
        m = {'mean','median'};  n = round(p.numberOfTraces);
        if n >= size(S.d,2)-1, dur('The window must be smaller than the number of traces in the profile (%d).',size(S.d,2)); end
        S.d = removeHorizontalLines(S.d, m{p.meanMedian}, n);
    case 'kHighpass'
        if size(S.d,2) < 25, dur('At least 25 traces are needed.'); end
        S.d = k_highpass(S.d, mean(diff(S.x)), p.kcutoff);
    case 'applyGain',       S.d = applygain(S.d, p.g);
    case 'sphericalDivergence',   S.d = sphericalDivergence(S.d, S.t);
    case 'attenuationCorrection', S.d = attenuationcorrection(S.d, S.t, p.sigma, p.eps);
    case 'normalization',   S.d = normalize2d(S.d, p.qclip);
    case 'envelope',        S.d = permute(envelope(permute(S.d,[3 2 1])),[3 2 1]);
    case 'constTraceDist',  [S.d,S.x,S.gc] = constTraceDist(S.d, p.dist, S.x, S.gc);
    case 'interpolation',   S.d = interpolation(S.d, round(p.gap));
    case 'turnProfiles',    [S.d,S.x,S.gc] = turnProfiles(S.d, S.x, S.gc);
    case 'exchange_x_y',    S.gc = exchange_x_y(S.gc);
    case 'helmertTransformation'
        c = load(dosya(p.coordsfile,'Point file'));
        if size(c,2) < 4, dur('The point file must have four columns: local x, local y, global x, global y.'); end
        S.gc = helmert(S.gc, c(:,1:2), c(:,3:4));
    case 'migration'
        esitMi();  d = S.d;  d(isnan(d)) = 0;
        d(10,d(10,:)==0) = eps;       % işlev profil kenarını 10. örnekte sıfır olmayan izden bulur
        [m,z] = isochrone_mig_2d_varV(d, S.x, S.t, hizAl(), p.aperture_mig, 0);
        if size(m,2) ~= numel(S.x), dur('The number of traces in the migration output does not match.'); end
        n = min(numel(z),size(m,1));           % alttaki boş satırları gpr.kirp zincirin sonunda atar
        S.d = m(1:n,:);  S.t = reshape(abs(z(1:n)),1,[]);  S.birim = "m";
    case 'topomigration'
        esitMi();
        if p.topo_kaynak == 2, T = ilkAlan(dosya(p.topofile,'topo.mat'));  topo = T{bag.k}(:)';
        elseif size(S.gc,2) < 3, dur('The coordinates have no elevation; choose a topo.mat.');
        else, topo = S.gc(:,3)'; end
        if numel(topo) ~= numel(S.x), dur('The number of elevations (%d) does not match the number of traces (%d).',numel(topo),numel(S.x)); end
        if p.topo_yumusat > 1, topo = smooth(topo,round(p.topo_yumusat))'; end
        v = hizAl();  dz = dt*min(v(:))/2;
        zmax = max(p.zmax, max(topo)+dz);      % eşitse özgün işlev 0. satıra yazıp duruyor
        zmin = p.zmin;  if zmin >= min(topo)-2*dz, dur('The lowest elevation must be below the surface (%.2f m).',min(topo)); end
        [m,z] = topomig2d_varV(S.d, S.x, S.t, topo, v, p.aperture_topomig, p.flag, 0, zmin, zmax);
        n = min(numel(z),size(m,1));
        S.d = m(1:n,:);  S.t = reshape(z(1)-z(1:n),1,[]);  S.birim = "m";  S.kot = z(1);
    otherwise, dur('Unknown step: %s',a.id);
end
S.t = S.t(:)';  S.x = S.x(:)';

    function dur(varargin), error('gpr:adim','%s: %s',a.ad,gpr.T(varargin{:})); end
    function bant(f1,f2)
        ny = 500/dt;
        if f1 >= f2, dur('The low frequency must be below the high frequency.'); end
        if f2+(f2-f1)/4 >= ny, dur('The high frequency is too high; the Nyquist frequency is %.0f MHz.',ny); end
    end
    function esitMi()
        if max(abs(diff(S.x)-mean(diff(S.x)))) > 1e-3, dur('The trace spacing is not constant; add the step Constant trace spacing above.'); end
        if any(all(isnan(S.d),1)), dur('There are empty traces; add the step Fill missing traces above.'); end
    end
    function v = hizAl()
        switch p.v_kaynak
            case 1, v = p.v;
            case 2
                if ~isfield(p,'v1d') || isempty(p.v1d), dur('No velocity picks yet; pick some on the Velocity page or use a constant velocity.'); end
                [tt,i] = sort(p.t1d(:));  vv = p.v1d(:);  vv = vv(i);  [tt,i] = unique(tt);  vv = vv(i);
                if isscalar(tt), v = vv; return, end
                w = interp1(tt,vv,S.t(:));  w(S.t(:)<tt(1)) = vv(1);  w(S.t(:)>tt(end)) = vv(end);
                v = repmat(w,1,numel(S.x));
            case 3
                T = ilkAlan(dosya(p.vfile,'vgrid.mat'));  v = T{bag.k};  if isscalar(v), return, end
                if size(v,2) ~= numel(S.x), dur('The number of traces in vgrid.mat (%d) does not match the data (%d).',size(v,2),numel(S.x)); end
                n = size(S.d,1);  v = v(min(1:n,size(v,1)),:);
        end
    end
    function f = dosya(f,ne)
        if isempty(f) || ~isfile(f), dur('%s not chosen.',gpr.T(ne)); end
    end
    function T = ilkAlan(f)
        q = load(f);  n = fieldnames(q);  T = q.(n{1});
        if numel(T) < bag.k, dur('The file has no profile %d.',bag.k); end
    end
end

function m = tek(m)
m = round(m);  m = m + (mod(m,2)==0);
end
