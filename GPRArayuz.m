classdef GPRArayuz < handle
% GPRArayuz  Graphical interface for MultichannelGPR.
%   GPRArayuz          opens the window. It starts empty; data is loaded only when you choose it.
%   GPRArayuz('cikis') also closes MATLAB when the window is closed (used by START.bat).
%
% Everything you see is the page in the folder arayuz. This class passes the page's
% commands (the k_* methods) to the original MultichannelGPR functions.
%
% Copyright (C) 2026 MHÇ (github.com/mhcetin). GPL-3.0-or-later, see LICENSE.
% Calculations: MultichannelGPR by Tina Wunderlich, GPL-3.0.

    properties
        f; h                          % pencere, sayfa
        P = []                        % profiller
        klasor = ''                   % açık veri klasörü ('' = yok ya da yapay örnek)
        G = []; GB = []               % 3B grid, işlenmiş 3B blok
        D = []                        % son hesaplanan dilim serisi
    end
    properties (SetAccess = private)
        kok; gAnahtar = ''
        onb = struct('k',{},'an',{},'S',{},'hata',{})   % ara aşamalar (son iki profil)
        kan = struct('an','','G',{{}})                  % son hizalanan profilin kanalları
        son = {}                      % bütün profillerin son hali
        kuyruk = {}; mesgul = false; iptal = false; pk = {}; nb = 0
        cikis = false; isler = {}; gunluk = []; sonBildir = 0
    end

    methods
        function o = GPRArayuz(kip)
            o.cikis = nargin > 0 && strcmp(kip,'cikis');
            o.kok = gpr.yolKur();
            if nargin > 0 && strcmp(kip,'penceresiz'), return, end        % yalnız calistir() ile sınamak için
            e = get(0,'ScreenSize');  w = min(1560,e(3)-60);  y = min(920,e(4)-110);
            o.f = uifigure('Name','GPR','Position',[max(1,(e(3)-w)/2) max(40,(e(4)-y)/2) w y],'Color',[.863 .89 .878], ...
                'CloseRequestFcn',@(~,~) o.kapat());
            if e(3) < 1700, o.f.WindowState = 'maximized'; end
            g = uigridlayout(o.f,[1 1],'Padding',0,'RowSpacing',0,'BackgroundColor',[.863 .89 .878]);
            o.h = uihtml(g,'HTMLSource',fullfile(fileparts(mfilename('fullpath')),'arayuz','index.html'), ...
                'HTMLEventReceivedFcn',@(~,e) o.gelen(e.HTMLEventData));
            if nargout == 0, clear o, end
        end

        function gelen(o, d)
        % Sayfadan gelen komut. Uzun iş sürerken gelenler sıraya girer.
            if strcmp(d.ad,'iptal'), o.iptal = true; return, end
            o.kuyruk{end+1} = d;
            if o.mesgul, return, end
            o.mesgul = true;  t = onCleanup(@() o.bosalt());
            while ~isempty(o.kuyruk) && isvalid(o.f)
                d = o.kuyruk{1};  o.kuyruk(1) = [];  o.iptal = false;
                c = o.calistir(d.ad,d.v);  c.id = d.id;
                if isvalid(o.h), sendEventToHTMLSource(o.h,'cevap',c); end
            end
        end

        function c = calistir(o, ad, v)
        % Tek komutu çalıştırır; sonucu JSON + ikili veri (base64) olarak döndürür.
            if ischar(v) || isstring(v), v = jsondecode(char(v)); end
            o.pk = {};  o.nb = 0;  s = tic;
            try
                y = o.(['k_' ad])(v);
                c = struct('ok',true,'j',jsonencode(y),'b',gpr.b64(vertcat(o.pk{:})));
            catch h
                m = h.message;
                if ~startsWith(h.identifier,'gpr:'), m = sprintf('%s (%s, line %d)',m,h.stack(1).name,h.stack(1).line); end
                c = struct('ok',false,'j',jsonencode(struct('mesaj',m,'tur',h.identifier)),'b','');
            end
            o.gunluk = [o.gunluk; {ad toc(s) c.ok}];  o.pk = {};
        end

        % ---------------------------------------------------------- başlangıç
        function y = k_baslat(o,~)
            y = struct('dil',gpr.dil(),'diller',{gpr.dil('liste')},'sozluk',{gpr.dil('sozluk')},'kok',o.kok,'adimlar',{gpr.adimlar()},'adimlar3',{gpr.adimlar3()},'betikler',{gpr.betikler(o.kok)}, ...
                'sonlar',{o.sonlar()},'oturum',o.sonOturum());
        end
        function y = k_dil(o,v), gpr.dil(v.dil);  y = o.k_baslat(); end
        function y = k_klasorSec(o,v)
            b = gpr.al(v,'bas','');  if isempty(b) || ~isfolder(b), b = getpref('GPRArayuz','sonYer',fileparts(o.kok)); end
            if ~ischar(b) || ~isfolder(b), b = pwd; end
            y = uigetdir(b,gpr.al(v,'baslik',gpr.T('Choose the data folder')));  figure(o.f);
            if isequal(y,0), y = ''; else, setpref('GPRArayuz','sonYer',y); end
        end
        function y = k_dosyaSec(o,v)
            [a,b] = uigetfile(gpr.al(v,'filtre','*.*'),gpr.al(v,'baslik',gpr.T('Choose a file')),[gpr.al(v,'bas',o.klasor) filesep]);  figure(o.f);
            if isequal(a,0), y = ''; else, y = fullfile(b,a); end
        end
        function y = k_tani(~,v)
            if ~isfolder(v.klasor), gpr.hata('gpr:oku','Folder does not exist: %s',v.klasor); end
            y = struct('klasor',v.klasor,'bicimler',{gpr.tani(v.klasor)});
        end

        % ---------------------------------------------------------- veri
        function y = k_ac(o,v)
            Q = gpr.oku(v.klasor,gpr.al(v,'bicim',''),@(q,m) o.bildir(q,[gpr.T('Reading: ') m]));
            o.yukle(Q,v.klasor);
            L = [{struct('klasor',v.klasor,'bicim',gpr.al(v,'bicim',''),'n',numel(Q))} o.sonlar()];
            [~,i] = unique(cellfun(@(q) q.klasor,L,'uni',0),'stable');  L = L(i);  setpref('GPRArayuz','sonlar',jsonencode(L(1:min(end,6))));
            y = o.ozet();
        end
        function y = k_ornek(o,~), o.bildir(.3,gpr.T('Creating the synthetic example')); o.yukle(gpr.ornek(),''); y = o.ozet(); end
        function y = k_koordinat(o,v)
        % v.K: her profil için [x başı, y başı, x sonu, y sonu]. İzler iki uç arasına eşit dağıtılır.
            K = v.K;  if size(K,2) ~= 4, K = reshape(K,4,[])'; end
            if size(K,1) ~= numel(o.P) || any(~isfinite(K(:))), gpr.hata('gpr:veri','Four numbers are needed for each profile.'); end
            Q = o.P;
            for k = 1:numel(Q)
                L = hypot(K(k,3)-K(k,1),K(k,4)-K(k,2));  if ~(L > 0), gpr.hata('gpr:veri','%s: start and end are the same point.',Q(k).ad); end
                u = linspace(0,1,size(Q(k).d,2))';  Q(k).x = L*u';  Q(k).gc(:,1:2) = K(k,1:2)+u*(K(k,3:4)-K(k,1:2));  Q(k).konumsuz = false;
            end
            o.yukle(Q,o.klasor);  y = o.ozet();
        end
        function y = k_kapat(o,~), o.yukle([],''); y = true; end
        function yukle(o,Q,k)
            o.P = Q;  o.klasor = k;  o.onb(:) = [];  o.son = cell(1,numel(Q));  o.kan.an = '';  o.G = [];  o.GB = [];  o.D = [];  o.gAnahtar = '';
        end
        function y = ozet(o)
            n = numel(o.P);  L = cell(1,n);
            for k = 1:n
                p = o.P(k);  [ns,nx] = size(p.d);
                iz = unique(round(linspace(1,nx,min(nx,180))));  or = unique(round(linspace(1,ns,min(ns,72))));
                m = p.d(or,iz);  m = m-mean(m,2,'omitnan');  s = gpr.yuzde(abs(m(:)),96);  if ~(s>0), s = 1; end
                yo = unique(round(linspace(1,nx,min(nx,60))));
                L{k} = struct('ad',p.ad,'nx',nx,'ns',ns,'dt',p.t(2)-p.t(1),'L',p.x(end)-p.x(1),'dx',median(diff(p.x)),'tson',p.t(end), ...
                    'olu',{num2cell(p.olu)},'sivri',p.sivri,'cevrildi',p.cevrildi,'grup',p.grup,'kanal',p.kanal,'konumsuz',p.konumsuz,'anten',p.anten,'baslik',p.baslik, ...
                    'yx',{num2cell(p.gc(yo,1)')},'yy',{num2cell(p.gc(yo,2)')},'z',{num2cell([min(p.gc(:,3)) max(p.gc(:,3))])}, ...
                    'kucuk',o.mat(uint8(max(1,min(255,128+127*m/s))),'u8'));
            end
            y = struct('klasor',o.klasor,'birim',o.P(1).birim,'profiller',{L},'oneri',{gpr.oneri(o.P)});
        end

        % ---------------------------------------------------------- işlem
        function y = k_kesit(o,v)
        % k. profilin zincirdeki v.asama adımından sonraki hali (0 = ham).
            [T,sec] = o.asamalar(v.k,v.A);  A = gpr.hucre(v.A);  a = gpr.al(v,'asama',numel(A));
            j = 1+sum(sec <= a);  y.hata = [];
            if ~isempty(T.hata), y.hata = struct('adim',sec(T.hata.i)-1,'mesaj',T.hata.mesaj); end
            S = T.S{min(j,numel(T.S))};  y.tTam = S.t(end);  y = o.kesitYaz(y,gpr.kirp(S));
            if gpr.al(v,'izler',false)
                q = cell(1,numel(T.S));
                for i = 1:numel(q), q{i} = o.izOzet(gpr.kirp(T.S{i})); end
                y.izler = q;  y.sec = num2cell(sec-1);
            end
        end
        function y = k_kesitler(o,v)
        % Dilimler sayfasının altındaki işlenmiş kesit (son hal).
            y = o.kesitYaz(struct(),o.islenmis(v.k,v.A));
        end
        function y = kesitYaz(o,y,S)
            iz = 1:size(S.d,2);  or = 1:size(S.d,1);
            if numel(iz) > 4000, iz = unique(round(linspace(1,numel(iz),4000))); end
            if numel(or) > 2500, or = unique(round(linspace(1,numel(or),2500))); end
            y.d = o.mat(S.d(or,iz),'i16');  y.x = {S.x(iz(1)) S.x(iz(end))};  y.t = {S.t(or(1)) S.t(or(end))};
            y.nx = size(S.d,2);  y.birim = S.birim;  y.kot = S.kot;  y.xl = o.mat(S.x(iz),'f32');  y.spek = [];
            if S.birim == "ns" && numel(S.t) > 16
                d = S.d(:,unique(round(linspace(1,size(S.d,2),min(200,size(S.d,2))))));  d(isnan(d)) = 0;
                [f,g] = makeAmpspec(S.t,d-mean(d,1));  g = mean(g,2);  i = unique(round(linspace(1,numel(f),min(400,numel(f)))));
                y.spek = struct('f',o.mat(f(i),'f32'),'g',o.mat(g(i),'f32'));
            end
        end
        function q = izOzet(o,S)
            [ns,nx] = size(S.d);  iz = unique(round(linspace(1,nx,min(nx,160))));  n = min(ns,110);  or = unique(round(linspace(1,ns,n)));
            m = S.d(or,iz);  s = max(abs(m),[],1);  s(~(s>0)) = 1;
            q = struct('m',o.mat(uint8(128+127*m./s),'u8'),'x',{{S.x(1) S.x(end)}});
        end
        function [T,sec] = asamalar(o,k,A)
        % Açık adımların her birinden sonraki durum; yalnız değişen yerden sonrası hesaplanır.
            o.gerek(k);  A = gpr.ayir(A);  sec = find(cellfun(@(a) a.acik,A));  B = A(sec);
            an = cellfun(@(a) jsonencode({a.id a.par}),B,'uni',0);
            i = find([o.onb.k]==k,1);
            if isempty(i), T = struct('k',k,'an',{{}},'S',{{gpr.ham(o.P(k))}},'hata',[]); else, T = o.onb(i);  o.onb(i) = []; end
            n = 0;  while n < min(numel(an),numel(T.S)-1) && strcmp(an{n+1},T.an{n+1}), n = n+1; end
            T.S = T.S(1:n+1);  T.hata = [];
            for j = n+1:numel(B)
                try, T.S{j+1} = gpr.adimUygula(T.S{j},B{j},o.baglam(k,B(1:j-1)));
                catch h, T.hata = struct('i',j,'mesaj',h.message);  break, end
                if numel(B)-n > 3, o.bildir((j-n)/(numel(B)-n),B{j}.ad); end
            end
            T.an = an(1:numel(T.S)-1);
            if numel(o.onb) > 1, o.onb(1) = []; end
            o.onb(end+1) = T;
            if isempty(T.hata), o.son{k} = struct('an',strjoin(an,'|'),'S',T.S{end}); end
        end
        function b = baglam(o,k,B)
            b = struct('k',k,'grup',[]);  g = find([o.P.grup]==o.P(k).grup);
            if numel(g) > 1, b.grup = @(ms) o.hizala(g,find(g==k),B,ms); end
        end
        function d = hizala(o,g,j,B,ms)
        % channelshift bir profilin bütün kanallarını birlikte ister; sonuç kanaldan kanala saklanır.
            an = [jsonencode({g ms}) strjoin(cellfun(@(a) jsonencode({a.id a.par}),B,'uni',0),'|')];
            if ~strcmp(o.kan.an,an), o.kan = struct('an',an,'G',{channelshift(arrayfun(@(i) o.sade(i,B),g,'uni',0),ms)}); end
            d = o.kan.G{j};
        end
        function d = sade(o,i,B), S = gpr.isle(o.P(i),B,[],struct('k',i)); d = S.d; end
        function S = islenmis(o,k,A)
            o.gerek(k);  A = gpr.ayir(A);  A = A(cellfun(@(a) a.acik,A));  an = strjoin(cellfun(@(a) jsonencode({a.id a.par}),A,'uni',0),'|');
            if ~isempty(o.son{k}) && strcmp(o.son{k}.an,an), S = o.son{k}.S;  return, end
            S = gpr.ham(o.P(k));
            for j = 1:numel(A), S = gpr.adimUygula(S,A{j},o.baglam(k,A(1:j-1))); end
            S = gpr.kirp(S);  o.son{k} = struct('an',an,'S',S);
        end
        function A = zamanda(~,A)
        % Zincirin migrasyondan önceki bölümü.
            A = gpr.hucre(A);  i = find(cellfun(@(a) ismember(a.id,{'migration','topomigration'}) && a.acik,A),1);
            if ~isempty(i), A = A(1:i-1); end
        end

        % ---------------------------------------------------------- grid, dilim
        function y = k_grid(o,v)
            sec = gpr.al(v,'profiller',1:numel(o.P));  sec = sec(:)';  an = jsonencode({v.A sec v.dx gpr.al(v,'dondur',0) gpr.al(v,'kenar',0)});
            if isempty(o.G) || ~strcmp(an,o.gAnahtar)
                L = cell(1,numel(sec));
                for i = 1:numel(sec), o.bildir(.8*i/numel(sec),[gpr.T('Processing: ') o.P(sec(i)).ad]);  L{i} = o.islenmis(sec(i),v.A); end
                o.bildir(.85,gpr.T('Binning to the grid'));  o.G = gpr.gridle(L,v.dx,v);  o.GB = [];  o.gAnahtar = an;
            end
            G = o.G;  e = squeeze(mean(mean(abs(G.data),1,'omitnan'),2,'omitnan'));
            y = struct('nx',size(G.x,2),'ny',size(G.x,1),'nt',numel(G.t),'x',{num2cell(G.x(1,[1 end]))},'y',{num2cell(G.y([1 end],1)')}, ...
                't',{num2cell(G.t([1 end]))},'dt',G.t(2)-G.t(1),'birim',G.birim,'kot',G.kot,'aci',G.aci,'dolu',mean(G.say(:)>0),'topo',{num2cell([min(G.z(:)) max(G.z(:))])}, ...
                'say',o.mat(uint8(min(255,G.say)),'u8'),'enerji',o.mat(e,'f32'),'dx',G.dx);
        end
        function y = k_dilim(o,v)
        % v.pencere: [bas son; ...] verilirse yalnız onlar, yoksa seri (t_start...t_end)
            if isempty(o.G), gpr.hata('gpr:dilim','The grid must be built first.'); end
            G = o.G;  if gpr.al(v,'proc',0) && ~isempty(o.GB), G = o.GB; end
            if ~isempty(gpr.al(v,'pencere',[]))
                a = v.pencere;  if size(a,2) ~= 2, a = reshape(a,2,[])'; end
                a = min(max(a,0),G.t(end)+eps);  if v.method > 2, a(:,2) = a(:,1); end
            else, a = gpr.araliklar(v,G.t); end
            if size(a,1) > 400, gpr.hata('gpr:dilim','This would give %d slices; use thicker slices.',size(a,1)); end
            q = gpr.dilimle(G,a,v,@(q,m) o.bildir(q,m));
            if isempty(gpr.al(v,'pencere',[])), o.D = q; end
            y = struct('x',{num2cell(q.x([1 end]))},'y',{num2cell(q.y([1 end]))},'aralik',{num2cell(a,2)},'birim',q.birim, ...
                'dilim',{cellfun(@(m) o.mat(m,'i16'),q.dilim,'uni',0)});
        end
        function y = k_blok(o,v)
            if isempty(o.G), gpr.hata('gpr:dilim','The grid must be built first.'); end
            if isempty(gpr.hucre(v.A3)), o.GB = o.G; else, o.GB = gpr.blok(o.G,v.A3,@(q,m) o.bildir(q,m)); end
            G = o.GB;  [ny,nx,nt] = size(G.data);  st = max(1,ceil(nt/320));  sx = max(1,ceil(max(nx,ny)/512));
            q = G.data(1:sx:end,1:sx:end,1:st:end);  s = gpr.yuzde(abs(q(:)),99.5);  if ~(s>0), s = 1; end
            u = uint8(max(1,min(255,128+127*q/s)));  u(isnan(q)) = 0;
            y = struct('n',{num2cell(size(q))},'v',o.mat(reshape(u,[],1),'u8'),'x',{num2cell(G.x(1,[1 end]))},'y',{num2cell(G.y([1 end],1)')}, ...
                't',{num2cell(G.t([1 end]))},'birim',G.birim,'olcek',s,'tam',{num2cell([ny nx nt])});
        end
        function y = k_cit(o,v)
            n = numel(o.P);  L = cell(1,n);
            for k = 1:n
                o.bildir(k/n,[gpr.T('Preparing: ') o.P(k).ad]);  S = o.islenmis(k,v.A);  [ns,nx] = size(S.d);
                iz = unique(round(linspace(1,nx,min(nx,700))));  or = unique(round(linspace(1,ns,min(ns,360))));  q = S.d(or,iz);
                s = gpr.yuzde(abs(q(:)),99);  if ~(s>0), s = 1; end
                yo = unique(round(linspace(1,nx,min(nx,40))));
                L{k} = struct('ad',o.P(k).ad,'d',o.mat(uint8(max(1,min(255,128+127*q/s))),'u8'),'gx',{num2cell(S.gc(yo,1)')},'gy',{num2cell(S.gc(yo,2)')}, ...
                    'u',{num2cell((yo-1)/(nx-1))},'t',{num2cell(S.t([1 end]))},'birim',S.birim);
            end
            y = L;
        end
        function y = k_hiz(o,v)
            S = o.islenmis(v.k,o.zamanda(v.A));  y = gpr.hizUydur(S,v.x0,v.t0,gpr.al(v,'yari',1));  y.aralik = num2cell(y.aralik);
        end

        % ---------------------------------------------------------- özgün betikler
        function y = k_betikKos(o,v)
            R = gpr.betikKos(o.kok,v.dosya,v.deger,v);  R.klasor = gpr.al(v,'klasor','');  R.once = now;  o.isler{end+1} = R; %#ok<TNOW1>
            y = struct('no',numel(o.isler),'is',R.is,'ad',R.ad);
        end
        function y = k_betikDurum(o,v)
            R = o.isler{v.no};  y = struct('durum','','gunluk','','mat','');
            try, y.durum = strtrim(fileread(fullfile(R.is,'durum.txt'),'Encoding','UTF-8')); catch, end
            try, s = fileread(fullfile(R.is,'gunluk.txt'),'Encoding','UTF-8');  y.gunluk = s(max(1,end-6000):end); catch, end
            if (strcmp(y.durum,'bitti') || startsWith(y.durum,'hata')) && ~isempty(R.klasor)            % üretilen radargrams.mat hangi klasörde?
                m = dir(fullfile(R.klasor,'**','radargrams.mat'));  m = m([m.datenum] > R.once-1/86400);
                if ~isempty(m), [~,i] = max([m.datenum]);  y.mat = m(i).folder; end
            end
        end
        function y = k_adimsiz(~,v)
        % Betiğin yeni oluşturduğu settings.txt'de bütün adımları kapatır: veri ham açılır, işleme arayüzde yapılır.
            f = fullfile(v.klasor,v.dosya);  s = regexprep(fileread(f),'(^|\n)(do_\w+)[ \t]+\d+','$1$2 0');
            h = fopen(f,'w');  fwrite(h,s);  fclose(h);  y = true;
        end
        function y = k_goster(~,v)
            if ispc, system(sprintf('explorer "%s"',strrep(v.yol,'/','\'))); elseif ismac, system(sprintf('open "%s"',v.yol)); else, system(sprintf('xdg-open "%s" &',v.yol)); end
            y = true;
        end
        function y = k_betikMetni(o,v), y = fileread(fullfile(o.kok,v.dosya)); end

        % ---------------------------------------------------------- dışa aktarma, oturum
        function y = k_aktar(o,v)
            y = gpr.aktar(o,v,@(q,m) o.bildir(q,m));
        end
        function y = k_aktarYeri(o,~)
            b = o.klasor;  if isempty(b), b = fullfile(userpath,'x'); if isempty(userpath), b = fullfile(pwd,'x'); end, end
            y = fullfile(fileparts(b),gpr.T('GPR_Results'));
        end
        function y = k_oturumYaz(o,v)
            d = gpr.al(v,'dosya','');
            if isempty(d)
                [a,b] = uiputfile({'*.gpr.json',gpr.T('GPR session')},gpr.T('Save session'),fullfile(gpr.al(v,'bas',getpref('GPRArayuz','sonYer',pwd)),gpr.T('session.gpr.json')));  figure(o.f);
                if isequal(a,0), y = ''; return, end
                d = fullfile(b,a);
            end
            yaz(d,v.icerik);  y = d;
        end
        function y = k_oturumOku(o,v)
            d = gpr.al(v,'dosya','');
            if isempty(d), [a,b] = uigetfile({'*.gpr.json',gpr.T('GPR session')},gpr.T('Open session'),getpref('GPRArayuz','sonYer',pwd));  figure(o.f);  if isequal(a,0), y = ''; return, end, d = fullfile(b,a); end
            if strcmp(d,'son'), d = sonDosya(); end
            y = fileread(d,'Encoding','UTF-8');
        end
        function y = k_otosakla(~,v), yaz(sonDosya(),v.icerik); y = true; end
        function y = k_resim(o,v)
        % Ekrandaki görüntüyü (base64 PNG) dosyaya yazar.
            [a,b] = uiputfile({'*.png','PNG'},gpr.T('Save picture'),fullfile(getpref('GPRArayuz','sonYer',pwd),v.ad));  figure(o.f);  y = '';
            if isequal(a,0), return, end
            f = fopen(fullfile(b,a),'w');  fwrite(f,matlab.net.base64decode(v.b));  fclose(f);  y = fullfile(b,a);
        end

        function bildir(o, oran, metin)
        % İlerlemeyi sayfaya yollar; İptal'e basıldıysa işi durdurur.
            if o.iptal, o.iptal = false; gpr.hata('gpr:iptal','Cancelled.'); end
            if isempty(o.h) || ~isvalid(o.h), if ~isempty(o.h), gpr.hata('gpr:iptal','The window was closed.'); end, return, end
            s = now*86400; %#ok<TNOW1>
            if s-o.sonBildir < .12, return, end
            o.sonBildir = s;  sendEventToHTMLSource(o.h,'ilerleme',struct('oran',oran,'metin',metin));  drawnow
        end
        function kapat(o)
            delete(o.f);  if o.cikis, exit force; end
        end
    end

    methods (Access = private)
        function gerek(o,k)
            if isempty(o.P), gpr.hata('gpr:veri','No data is open.'); end
            if k < 1 || k > numel(o.P), gpr.hata('gpr:veri','There is no profile %d.',k); end
        end
        function bosalt(o), if isvalid(o), o.mesgul = false; end, end
        function m = mat(o, M, tip)
        % Matrisi ikili pakete ekler; sayfaya yerini anlatan küçük bir tanım döner.
            n = size(M);  olc = 1;
            switch tip
                case 'i16'
                    M = double(M);  a = max(abs(M(:)),[],'omitnan');  if ~(a > 0) || ~isfinite(a), a = 1; end
                    olc = a/32767;  if a <= 32767 && all(M(~isnan(M)) == fix(M(~isnan(M)))), olc = 1; end
                    b = isnan(M);  M = int16(M/olc);  M(b) = -32768;
                case 'f32', M = single(M);
                case 'u8',  M = uint8(M);
            end
            u = typecast(M(:),'uint8');  bos = mod(-numel(u),4);
            m = struct('tip',tip,'o',o.nb,'n',{num2cell(n(1:2))},'c',olc);
            o.pk{end+1} = [u(:);zeros(bos,1,'uint8')];  o.nb = o.nb+numel(u)+bos;
        end
    end
    methods (Static, Access = private)
        function L = sonlar()
            L = gpr.hucre(jsondecode(getpref('GPRArayuz','sonlar','[]')));  if ~isempty(L), L = L(cellfun(@(q) isfolder(q.klasor),L)); end
        end
        function y = sonOturum()
            y = [];  d = sonDosya();
            if isfile(d), try, q = jsondecode(fileread(d,'Encoding','UTF-8'));  y = q.ozet;  catch, y = []; end, end
        end
    end
end

function d = sonDosya(), d = fullfile(prefdir,'GPRArayuz_son.gpr.json'); end
function yaz(d,s), f = fopen(d,'w','n','UTF-8');  if f < 0, gpr.hata('gpr:yaz','Could not write the file: %s',d); end, fwrite(f,unicode2native(s,'UTF-8'));  fclose(f); end
