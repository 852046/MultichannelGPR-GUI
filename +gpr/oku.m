function P = oku(klasor, bicim, ilerleme)
% Veriyi arayüzün profil yapısına okur. bicim: 'mala' (.rad/.rd3/.corc) ya da
% 'mat' (MultichannelGPR radargrams.mat). Kaynak dosyalar değişmez.
if nargin < 2 || isempty(bicim)
    bicim = 'mala';  if isfile(fullfile(klasor,'radargrams.mat')), bicim = 'mat'; end
end
if nargin < 3, ilerleme = @(varargin) []; end
P = struct('ad',{},'d',{},'t',{},'x',{},'gc',{},'birim',{},'olu',{},'sivri',{},'cevrildi',{},'baslik',{},'anten',{},'grup',{},'kanal',{},'konumsuz',{});
switch bicim
    case 'mala'
        L = dir(fullfile(klasor,'*.rad'));  L = L(~startsWith({L.name},'.'));
        L = L(arrayfun(@(q) isfile(fullfile(klasor,[q.name(1:end-4) '.corc'])),L));
        if isempty(L), gpr.hata('gpr:oku','There is no MALA profile with a .corc file in this folder.'); end
        for k = 1:numel(L)
            [~,ad] = fileparts(L(k).name);  ilerleme(k/numel(L), ad);
            if ~isfile(fullfile(klasor,[ad '.rd3'])), gpr.hata('gpr:oku','The file %s.rd3 is missing.',ad); end
            [d,dt,ns,X,Y,Z] = readmala_single(klasor, ad, 0);
            gc = [X(:) Y(:) Z(:)];  x = hypot(gc(:,1)-gc(1,1), gc(:,2)-gc(1,2))';
            ilk = gc(1,1:2);  [d,x,gc] = turnProfiles(d,x,gc);
            B = gpr.baslik(fullfile(klasor,L(k).name));
            f = str2double(regexp(gpr.al(B,'ANTENNAS',''),'\d+(?=\s*MHz)','match','once'));
            P(k) = yap(ad, d, (0:ns-1)*dt, x, gc, "ns", f, B, k, 1);
            P(k).cevrildi = any(abs(gc(1,1:2)-ilk) > 1e-6);
        end
    case 'mat'
        q = @(a) ilkAlan(fullfile(klasor,[a '.mat']));
        R = q('radargrams');  X = q('x');  G = q('global_coords');  t = q('t');  t = t(:)';
        if ~iscell(R), R = {R}; X = {X}; G = {G}; end
        birim = "ns";  if t(1) > t(end) || t(end) < 25 && any(t < 0), birim = "m"; t = abs(t-t(1)); end
        ad = compose("profile_%03d",1:numel(R));  gr = 1:numel(R);  kn = ones(1,numel(R));
        f = fullfile(klasor,'radargrams.txt');
        if isfile(f)
            s = readlines(f);  s = s(2:end);  s = s(strlength(strtrim(s))>0);
            if numel(s) >= numel(R)
                w = arrayfun(@(z) split(strtrim(z),sprintf('\t')),s(1:numel(R)),'uni',0);
                if all(cellfun(@numel,w) >= 2), ad = cellfun(@(z) erase(z(2),[".DZT" ".DT1" ".rd3"]),w)'; end
                if all(cellfun(@numel,w) >= 3)
                    kn = cellfun(@(z) str2double(z(3)),w)';
                    if all(isfinite(kn)) && max(kn) > 1, [~,~,gr] = unique(ad,'stable'); gr = gr(:)'; ad = ad + " k" + kn; else, kn(:) = 1; end
                end
            end
        end
        z = regexprep(ad,'_\d+$','');                        % gpr.matYaz'ın eklediği sıra numarası
        if all(endsWith(ad,"_"+(1:numel(ad)))) && numel(unique(z)) == numel(z), ad = z; end
        [~,~,ic] = unique(ad,'stable');                       % aynı adlı profiller ayrılsın
        for i = 1:numel(R), if nnz(ic==ic(i)) > 1, ad(i) = ad(i) + " (" + nnz(ic(1:i)==ic(i)) + ")"; end, end
        for k = 1:numel(R)
            ilerleme(k/numel(R), char(ad(k)));  d = double(R{k});  g = double(G{k});
            if size(g,1) ~= size(d,2) && size(g,2) == size(d,2), g = g'; end
            if size(g,2) < 3, g(:,3) = 0; end
            xk = double(X{k}(:)');  yok = isempty(xk) || any(~isfinite(xk)) || ~(max(xk)-min(xk) > 0) || any(any(~isfinite(g(:,1:2)))) || ~any(any(diff(g(:,1:2))));
            if yok                                           % konum kaydı yok: geçici yerleşim, sonra elle girilir
                xk = (0:size(d,2)-1)*0.05;  g = [xk' repmat(k-1,numel(xk),1) zeros(numel(xk),1)];
            end
            P(k) = yap(char(ad(k)), d, t(1:size(d,1)), xk, g, birim, NaN, struct('Source','radargrams.mat'), gr(k), kn(k));  P(k).konumsuz = yok;
        end
    otherwise, gpr.hata('gpr:oku','This format is not read directly: %s',bicim);
end
end

function p = yap(ad,d,t,x,gc,birim,f,B,grup,kanal)
e = d - medfilt(d,3);  alt = round(size(d,1)*0.3):size(d,1);   % doğrudan dalganın altı
q = e(alt,:);  s = median(abs(q(~isnan(q))))*1.4826;
p = struct('ad',ad,'d',d,'t',t,'x',x,'gc',gc,'birim',birim,'olu',find(all(d==0|isnan(d),1)), ...
    'sivri',nnz(abs(q) > max(40*s,2000*(max(abs(d(:)))>1e4))),'cevrildi',false,'baslik',B,'anten',f,'grup',grup,'kanal',kanal,'konumsuz',false);
end
function v = ilkAlan(f)
if ~isfile(f), gpr.hata('gpr:oku','Missing file: %s',f); end
q = load(f);  n = fieldnames(q);  v = q.(n{1});
end
