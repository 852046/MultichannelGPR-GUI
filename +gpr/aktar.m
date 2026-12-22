function y = aktar(o, v, bildir)
% Seçilen çıktıları yazar: 300 dpi şekiller, koordinatlı dilimler, Excel,
% MultichannelGPR .mat + settings.txt, SEG-Y, GeoJSON. Dönen: yazılan dosyalar.
y = struct('dosyalar',{{}},'uyarilar',{{}},'kok',v.kok);  s = v.sec;  A = gpr.ayir(v.A);  acik = A(cellfun(@(a) a.acik,A));
if isempty(o.P), gpr.hata('gpr:veri','No data is open.'); end
if ~isfolder(v.kok), mkdir(v.kok);  if ~isfolder(v.kok), gpr.hata('gpr:yaz','Could not create the folder: %s',v.kok); end, end
ks = double(v.profiller(:)');  dpi = gpr.al(v,'dpi',300);  kirp = gpr.al(v,'kirp',2);  R = gpr.renk(gpr.al(v,'renk','gri'));  RD = gpr.renk(gpr.al(v,'renkDilim','gley'));
uz = gpr.al(v,'bicim','png');  top = max(1,numel(ks)*(s.radar+s.adim+s.segy)+s.dilim+s.mat+s.tablo+s.geo);  n = 0;
sk = fullfile(v.kok,gpr.T('figures'));  if (s.radar || s.adim || s.dilim) && ~isfolder(sk), mkdir(sk); end
gorunurdu = get(0,'DefaultFigureVisible');  geriAl = onCleanup(@() set(0,'DefaultFigureVisible',gorunurdu)); %#ok<NASGU>

% Ana gövdede geçici değişken yok: iç işlevler ana gövdedeki adları paylaşır.
arrayfun(@profilCiktisi,ks);
if s.dilim, dilimSekilleri(); end
if s.mat, matDosyalari(); end
if s.segy && ~isempty(o.G), grid3Bsegy(); end
if s.tablo, adim(gpr.T('Tables'));  tablolar(); end
if s.geo, adim(gpr.T('GIS files'));  gis(); end
y.dosyalar = y.dosyalar(:)';

    function profilCiktisi(k)
        p = o.P(k);  H = gpr.ham(p);
        if s.radar
            adim(p.ad);  S = o.islenmis(k,v.A);
            kesit([gpr.T('raw_') p.ad],H,[p.ad gpr.T(', raw data')]);  kesit([gpr.T('processed_') p.ad],S,[p.ad gpr.T(', processed')]);
            f = sekil(24,8.5);  t = tiledlayout(f,1,2,'TileSpacing','compact','Padding','compact');
            radar(eks(t),H);  title(gca,gpr.T('a) Raw'));  radar(eks(t),S);  title(gca,gpr.T('b) Processed'));  kaydet(f,[gpr.T('raw_and_processed_') p.ad]);
            if S.birim == "ns"
                f = sekil(16,7);  ax = eks(f);  hold(ax,'on');  spek(ax,H,[.55 .6 .62],gpr.T('Raw'));  spek(ax,S,[.06 .24 .27],gpr.T('Processed'));
                xlabel(ax,gpr.T('Frequency (MHz)'));  ylabel(ax,gpr.T('Relative amplitude'));  legend(ax,'Box','off');  ylim(ax,[0 1.05]);  title(ax,[p.ad gpr.T(', mean amplitude spectrum')],'Interpreter','none');  kaydet(f,[gpr.T('spectrum_') p.ad]);
            end
        end
        if s.adim
            adim([gpr.T('Step by step: ') p.ad]);  S = H;  kesit(gpr.T('step00_raw_%s',p.ad),S,[p.ad gpr.T(', raw')]);
            for i = 1:numel(acik)
                S = gpr.adimUygula(S,acik{i},o.baglam(k,acik(1:i-1)));
                kesit(gpr.T('step%02d_%s_%s',i,acik{i}.id,p.ad),S,gpr.T('%s, step %d: %s',p.ad,i,acik{i}.ad));
                if strcmp(acik{i}.id,'makeAmpSpec'), f = sekil(16,7); ax = eks(f); spek(ax,S,[.06 .24 .27],'');  xlabel(ax,gpr.T('Frequency (MHz)'));  ylabel(ax,gpr.T('Relative amplitude'));  title(ax,gpr.T('%s, spectrum at step %d',p.ad,i),'Interpreter','none');  kaydet(f,gpr.T('step%02d_spectrum_%s',i,p.ad)); end
            end
        end
        if s.segy
            adim(['SEG-Y: ' p.ad]);  S = o.islenmis(k,v.A);  d = fullfile(v.kok,'segy');  if ~isfolder(d), mkdir(d); end
            try
                export2sgy2D(S.d,S.t(2)-S.t(1),S.gc(:,1),S.gc(:,2),fullfile(d,[p.ad '.sgy']),S.gc(:,3),gpr.al(v,'constoff',0));  ekle(fullfile('segy',[p.ad '.sgy']));
            catch h, uyar('Could not write SEG-Y (%s): %s',p.ad,h.message); end
        end
    end
    function dilimSekilleri()
        adim(gpr.T('Slices'));  G = o.G;
        if isempty(G), uyar('Slice figures were not written: no grid has been built on the Slices page yet.');
        else
            if gpr.al(v.dilim,'proc',0) && ~isempty(o.GB), G = o.GB; end
            W = gpr.hucre(v.pencereler);
            if ~isempty(W)
                ar = cell2mat(cellfun(@(w) [w.bas w.son],W(:),'uni',0));  if v.dilim.method > 2, ar(:,2) = ar(:,1); end
                Q = gpr.dilimle(G,ar,v.dilim);  e = oran(Q);  f = sekil(17,min(25,numel(W)*(14*e+1.6)+.8));  t = tiledlayout(f,numel(W),1,'TileSpacing','compact','Padding','compact');
                for i = 1:numel(W), harita(eks(t),Q,i,[W{i}.ad ', ' aralikMetni(Q,i)],true); end
                kaydet(f,gpr.T('slice_windows'));  geo(Q,gpr.T('window'));
            end
            D = o.D;  if isempty(D), D = seri(); end
            N = numel(D.dilim);  e = oran(D);  en = max(1,min(6,floor(24/(14*e+1.4))));
            for q = 1:ceil(N/en)
                bildir(n/top,gpr.T('Slice page %d/%d',q,ceil(N/en)));  j = (q-1)*en+1:min(q*en,N);
                f = sekil(16,numel(j)*(14*e+1.4)+.6);  t = tiledlayout(f,numel(j),1,'TileSpacing','compact','Padding','compact');
                for i = j, harita(eks(t),D,i,aralikMetni(D,i),false); end
                kaydet(f,gpr.T('slice_series_%02d',q));
            end
            if gpr.al(s,'geodilim',1), geo(D,gpr.T('slice')); end
        end
    end
    function matDosyalari()
        adim(gpr.T('MultichannelGPR files'));  d = fullfile(v.kok,'MultichannelGPR');  m = numel(o.P);  Ha = cell(1,m);  I = Ha;  on = 0;
        if ~isempty(acik) && strcmp(acik{1}.id,'izOnarim'), on = 1; end            % settings.txt'de yok: ham veriye önceden uygulanır
        for i = 1:m
            Ha{i} = gpr.ham(o.P(i));  if on, Ha{i} = gpr.adimUygula(Ha{i},acik{1}); end
            I{i} = o.islenmis(i,v.A);  bildir(n/top,[gpr.T('Writing: ') o.P(i).ad]);
        end
        ns = cellfun(@(q) numel(q.t),I);  if any(ns ~= ns(1)), uyar('The processed profiles have different numbers of samples; t.mat belongs to the first profile.'); end
        gpr.matYaz(d,Ha,Ha{1}.t,{o.P.ad},[o.P.kanal]);  ekle(fullfile('MultichannelGPR','radargrams.mat, x.mat, t.mat, global_coords.mat'));
        dis = gpr.ayarYaz(fullfile(d,'settings.txt'),A,d);  ekle(fullfile('MultichannelGPR','settings.txt'));
        if on, dis = dis(~strcmp(dis,acik{1}.ad)); end
        if ~isempty(dis), uyar('Steps that cannot be written to settings.txt: %s. The processed data does include them.',strjoin(dis,', ')); end
        hizDosyasi(d,Ha,I);
        t = I{1}.t;  if I{1}.birim == "m", if isnan(I{1}.kot), t = -t; else, t = I{1}.kot-t; end, end
        gpr.matYaz(fullfile(d,'processed'),I,t,{o.P.ad},[o.P.kanal]);  ekle(fullfile('MultichannelGPR','processed','radargrams.mat, x.mat, t.mat, global_coords.mat'));
        if ~isempty(o.G), D = o.D;  if isempty(D), D = seri(); end, dilimMat(fullfile(d,'processed'),o.G,o.GB,D,v.dilim); end
    end
    function grid3Bsegy()
        try
            G = o.G;  if ~isempty(o.GB), G = o.GB; end
            export2sgy3D(fullfile(v.kok,'segy','grid3B.sgy'),G.t(2)-G.t(1),numel(G.t),G.x,G.y,G.data,G.z,G.ct);  ekle(fullfile('segy','grid3B.sgy'));
        catch h, uyar('Could not write 3D SEG-Y: %s',h.message); end
    end

    function D = seri()
        G = o.G;  if gpr.al(v.dilim,'proc',0) && ~isempty(o.GB), G = o.GB; end
        D = gpr.dilimle(G,gpr.araliklar(v.dilim,G.t),v.dilim);
    end
    function adim(m), bildir(n/top,m);  n = n+1; end
    function ekle(a), y.dosyalar{end+1} = a; end
    function uyar(varargin), y.uyarilar{end+1} = gpr.T(varargin{:}); end
    function kaydet(f,ad)
        q = fullfile(sk,[ad '.' uz]);
        if strcmp(uz,'png'), exportgraphics(f,q,'Resolution',dpi); else, exportgraphics(f,q,'ContentType','auto','Resolution',dpi); end
        close(f);  ekle(fullfile(gpr.T('figures'),[ad '.' uz]));
    end
    function kesit(ad,S,b), f = sekil(16,7.2);  ax = eks(f);  radar(ax,S);  title(ax,b,'Interpreter','none');  kaydet(f,ad); end
    function radar(ax,S)
        S = gpr.kirp(S);
        L = gpr.yuzde(abs(S.d(:)),100-kirp);  if ~(L > 0), L = 1; end
        t = S.t;  if ~isnan(S.kot), t = S.kot-S.t; end
        q = image(ax,'XData',S.x([1 end]),'YData',t([1 end]),'CData',S.d,'CDataMapping','scaled');  q.AlphaData = ~isnan(S.d);
        set(ax,'CLim',[-L L],'XLim',sort(S.x([1 end])),'YLim',sort(t([1 end])),'Layer','top');  if isnan(S.kot), ax.YDir = 'reverse'; end
        colormap(ax,R);  xlabel(ax,gpr.T('Distance (m)'));
        if S.birim == "ns", ylabel(ax,gpr.T('Time (ns)')); elseif isnan(S.kot), ylabel(ax,gpr.T('Depth (m)')); else, ylabel(ax,gpr.T('Elevation (m)')); end
    end
    function harita(ax,Q,i,b,isa)
        z = Q.dilim{i};  h = image(ax,'XData',Q.x([1 end]),'YData',Q.y([1 end]),'CData',z,'CDataMapping','scaled');  h.AlphaData = ~isnan(z);
        L = [gpr.yuzde(z(:),kirp) gpr.yuzde(z(:),100-kirp)];  if ~(L(2) > L(1)), L = [0 1]; end
        set(ax,'CLim',L,'YDir','normal','DataAspectRatio',[1 1 1],'XLim',Q.x([1 end]),'YLim',Q.y([1 end]),'Layer','top');  colormap(ax,RD);
        xlabel(ax,'x (m)');  ylabel(ax,'y (m)');  title(ax,b);  q = colorbar(ax);  q.Label.String = gpr.T('Amplitude');
        if isa
            hold(ax,'on');  an = gpr.hucre(v.anomaliler);
            for j = 1:numel(an), plot(ax,an{j}.x,an{j}.y,'o','Color',[.88 .27 .18],'MarkerSize',9,'LineWidth',1.4);  text(ax,an{j}.x,an{j}.y,sprintf('  %d',j),'Color',[.88 .27 .18],'FontSize',9,'FontWeight','bold'); end
        end
    end
    function m = aralikMetni(Q,i)
        a = Q.aralik(i,:);  hz = gpr.al(v,'v',.1);
        if Q.birim == "m", m = gpr.T('%.2f-%.2f m depth',a); else, m = gpr.T('%g-%g ns (about %.2f-%.2f m, v = %.3f m/ns)',a,a*hz/2,hz); end
    end
    function geo(Q,on)
    % GIS'te doğru yere oturan PNG + dünya dosyası
        d = fullfile(v.kok,gpr.T('slices_gis'));  if ~isfolder(d), mkdir(d); end
        [X,Y] = meshgrid(Q.x,Q.y);  T = gpr.renk(gpr.al(v,'renkDilim','gley'));
        for i = 1:numel(Q.dilim)
            z = Q.dilim{i};  L = [gpr.yuzde(z(:),kirp) gpr.yuzde(z(:),100-kirp)];  b = isnan(z);
            r = max(0,min(1,(z-L(1))/max(L(2)-L(1),eps)));  r(b) = 0;  im = ind2rgb(uint8(flipud(r)*255),T);
            ad = sprintf('%s_%02d_%g-%g%s',on,i,Q.aralik(i,:),Q.birim);
            imwrite(im,fullfile(d,[ad '.png']),'Alpha',double(~flipud(b)));  write_geoPNGW(X,Y,o.G.ct,fullfile(d,[ad '.pgw']));
        end
        ekle(fullfile(gpr.T('slices_gis'),gpr.T('%s_*.png + .pgw (slices: %d)',on,numel(Q.dilim))));
    end
    function t = migZamani(H,j)
    % Migrasyon adımına gelindiğindeki zaman ekseni (kesme ve seyreltmeden sonra)
        S = struct('d',zeros(numel(H.t),1),'t',H.t,'x',0,'gc',[0 0 0],'birim',"ns");
        for k = 1:j-1, if ismember(acik{k}.id,{'cutTWT','reduceNumberOfSamples'}), S = gpr.adimUygula(S,acik{k}); end, end
        t = S.t(:);
    end
    function hizDosyasi(d,Ha,I)
        j = find(cellfun(@(a) ismember(a.id,{'migration','topomigration'}),acik),1);  if isempty(j), return, end
        q = acik{j}.par;  w = cell(1,numel(Ha));  topo = w; %#ok<NASGU>
        if q.v_kaynak == 3 && isfile(q.vfile), copyfile(q.vfile,fullfile(d,'vgrid.mat'));
        else
            for i = 1:numel(Ha)
                if q.v_kaynak == 1 || isscalar(q.v1d), w{i} = q.v;  if q.v_kaynak == 2, w{i} = q.v1d; end
                else, [tt,z] = sort(q.t1d(:));  vv = q.v1d(:);  t = migZamani(Ha{i},j);  a = interp1(tt,vv(z),t);  a(t<tt(1)) = vv(z(1));  a(t>tt(end)) = vv(z(end));  w{i} = repmat(a,1,size(I{i}.d,2)); end
            end
            v_ = struct('v',{w}); save(fullfile(d,'vgrid.mat'),'-struct','v_');
        end
        ekle(fullfile('MultichannelGPR','vgrid.mat'));
        if strcmp(acik{j}.id,'topomigration')
            if q.topo_kaynak == 2 && isfile(q.topofile), copyfile(q.topofile,fullfile(d,'topo.mat'));
            else, topo = cellfun(@(S) S.gc(:,3),I,'uni',0); save(fullfile(d,'topo.mat'),'topo'); end
            ekle(fullfile('MultichannelGPR','topo.mat'));
        end
    end
    function tablolar()
        d = fullfile(v.kok,gpr.T('tables.xlsx'));
        if isfile(d), try, delete(d); catch, end, if isfile(d), uyar('tables.xlsx is open and could not be written; close Excel and try again.'); return, end, end
        P = o.P;  g = @(f) arrayfun(f,P)';
        writetable(table({P.ad}',g(@(q) q.gc(1,1)),g(@(q) q.gc(1,2)),g(@(q) q.gc(end,1)),g(@(q) q.gc(end,2)),g(@(q) q.x(end)-q.x(1)),g(@(q) size(q.d,2)),g(@(q) round(mean(diff(q.x)),4)), ...
            g(@(q) numel(q.t)),g(@(q) round(q.t(2)-q.t(1),4)),g(@(q) round((q.t(2)-q.t(1))*numel(q.t),2)),g(@(q) numel(q.olu)),'VariableNames', ...
            {gpr.T('Profile'),gpr.T('x start'),gpr.T('y start'),gpr.T('x end'),gpr.T('y end'),gpr.T('Length (m)'),gpr.T('Traces'),gpr.T('Trace spacing (m)'),gpr.T('Samples'),gpr.T('Sample interval'),gpr.T('Window length'),gpr.T('Empty traces')}),d,'Sheet',gpr.T('Profiles'));
        K = gpr.adimlar();  C = cell(0,5);
        for i = 1:numel(acik)
            q = K{cellfun(@(a) strcmp(a.id,acik{i}.id),K)};  m = {};
            for r = [q.par{:}]
                w = acik{i}.par.(r.k);
                if ~isempty(r.gorun), z = split(r.gorun,'=');  if acik{i}.par.(z{1}) ~= str2double(z{2}), continue, end, end
                if startsWith(r.tur,'secim'), z = split(extractAfter(r.tur,':'),'|');  w = z{w}; elseif isnumeric(w), w = strtrim(sprintf('%g ',w)); end
                m{end+1} = strtrim(sprintf('%s = %s %s',r.etiket,w,r.birim)); %#ok<AGROW>
            end
            C(end+1,:) = {i,q.ad,strjoin(m,'; '),q.islev,q.aciklama}; %#ok<AGROW>
        end
        if ~isempty(C), writetable(cell2table(C,'VariableNames',{gpr.T('No.'),gpr.T('Step'),gpr.T('Settings'),gpr.T('MultichannelGPR function'),gpr.T('What it does')}),d,'Sheet',gpr.T('Processing chain')); end
        M = gpr.hucre(v.olcumler);
        if ~isempty(M), M = [M{:}];
            writetable(table({M.profil}',[M.x0]',[M.t0]',[M.v]',round((.299792./[M.v]').^2,2),round([M.v]'.*[M.t0]'/2,3),'VariableNames',{gpr.T('Profile'),'x (m)','t0 (ns)','v (m/ns)',gpr.T('Relative permittivity'),gpr.T('Depth (m)')}),d,'Sheet',gpr.T('Velocity picks')); end
        if ~isempty(o.G)
            q = v.dilim;  ym = {gpr.T('Sum of absolute amplitudes'),'RMS',gpr.T('Amplitude'),gpr.T('Absolute amplitude')};  im = {gpr.T('Linear (griddata)'),gpr.T('Inverse distance (IDW)')};
            Z = {gpr.T('Grid cell dx (m)'),o.G.dx;gpr.T('Slice cell dx_tsl (m)'),q.dx_tsl;gpr.T('Slice thickness'),q.thick;gpr.T('Overlap'),q.overlap;gpr.T('Start'),q.t_start;gpr.T('End'),q.t_end;gpr.T('Amplitude measure'),ym{q.method}; ...
                 gpr.T('Interpolation'),im{q.griding};gpr.T('IDW radius (m)'),q.radius;gpr.T('IDW power'),q.power;gpr.T('Mask radius (cells)'),q.nn_radius;gpr.T('Normalised to 0-1'),q.normTsl;gpr.T('Filled cells (%)'),round(100*mean(o.G.say(:)>0),1);gpr.T('Area rotation (°)'),o.G.aci};
            for w = gpr.hucre(v.pencereler), Z(end+1,:) = {[gpr.T('Window: ') w{1}.ad],sprintf('%g-%g %s',w{1}.bas,w{1}.son,o.G.birim)}; end %#ok<AGROW>
            Z(:,2) = cellfun(@(q) string(q),Z(:,2),'uni',0);  writetable(cell2table(Z,'VariableNames',{gpr.T('Setting'),gpr.T('Value')}),d,'Sheet',gpr.T('Slice settings'));
        end
        an = gpr.hucre(v.anomaliler);
        if ~isempty(an)
            W = gpr.hucre(v.pencereler);  T = table((1:numel(an))',cellfun(@(a) a.x,an)',cellfun(@(a) a.y,an)',cellfun(@(a) string(a.profil),an)',cellfun(@(a) string(gpr.al(a,'not','')),an)','VariableNames',{'No','x (m)','y (m)',gpr.T('Nearest profile'),gpr.T('Note')});
            if ~isempty(o.G) && ~isempty(W)
                ar = cell2mat(cellfun(@(w) [w.bas w.son],W(:),'uni',0));  if v.dilim.method > 2, ar(:,2) = ar(:,1); end
                Q = gpr.dilimle(o.G,ar,v.dilim);
                for i = 1:numel(W), z = Q.dilim{i};  orta = gpr.yuzde(z(:),50);
                    T.([W{i}.ad gpr.T(' (amplitude/median)')]) = cellfun(@(a) round(yakinGenlik(Q,z,a)/orta,2),an)'; end
            end
            writetable(T,d,'Sheet',gpr.T('Anomalies'));
        end
        ekle(gpr.T('tables.xlsx'));
    end
    function gis()
        F = {};
        for k = 1:numel(o.P), g = o.islenmis(k,v.A).gc;  i = unique(round(linspace(1,size(g,1),min(200,size(g,1)))));
            F{end+1} = struct('type','Feature','properties',struct(gpr.T('profile'),o.P(k).ad,gpr.T('length_m'),o.P(k).x(end)),'geometry',struct('type','LineString','coordinates',g(i,1:2))); end %#ok<AGROW>
        yazJ(gpr.T('profiles.geojson'),F);  F = {};  an = gpr.hucre(v.anomaliler);
        for i = 1:numel(an), F{end+1} = struct('type','Feature','properties',struct('no',i,gpr.T('profile'),an{i}.profil,gpr.T('note'),gpr.al(an{i},'not','')),'geometry',struct('type','Point','coordinates',[an{i}.x an{i}.y])); end %#ok<AGROW>
        if ~isempty(F), yazJ(gpr.T('anomalies.geojson'),F); end
    end
    function yazJ(ad,F), f = fopen(fullfile(v.kok,ad),'w','n','UTF-8');  fwrite(f,unicode2native(jsonencode(struct('type','FeatureCollection','features',{F})),'UTF-8'));  fclose(f);  ekle(ad); end
    function dilimMat(k,G,GB,D,q)
    % Radargrams2bins.m, Processing_3Dblocks.m ve make_Timeslices.m ile aynı klasör düzeni
        blokYaz(fullfile(k,'3D_Grid_R1'),G);  ekle(fullfile('MultichannelGPR','processed','3D_Grid_R1'));
        if ~isempty(GB), blokYaz(fullfile(k,'3D_Grid_R1','processed'),GB); end
        if isempty(D), return, end
        c = fullfile(k,'Timeslices','interpolated');  if ~isfolder(c), mkdir(c); end
        [xgrid_interp,ygrid_interp] = meshgrid(D.x,D.y);  tsl_interp = D.dilim(:);  t_startende = D.aralik;  mask_interp = double(~isnan(D.dilim{1})); %#ok<ASGLU>
        if D.birim == "m", mask_interp = cellfun(@(z) double(~isnan(z)),D.dilim,'uni',0); end %#ok<NASGU>
        topo_interp = griddata(G.x(~isnan(G.z)),G.y(~isnan(G.z)),G.z(~isnan(G.z)),xgrid_interp,ygrid_interp);  coordtrans = G.ct; %#ok<NASGU>
        ek = {};  if D.birim == "m", depth = G.t; maxElevation = G.kot; if isnan(maxElevation), maxElevation = 0; end, followTopo = q.followTopo; ek = {'depth','maxElevation','followTopo'}; save(fullfile(c,'depth.mat'),ek{:},'-v7.3'); end %#ok<NASGU>
        for w = ["xgrid_interp" "ygrid_interp" "tsl_interp" "t_startende" "mask_interp" "topo_interp" "coordtrans"], save(fullfile(c,w+".mat"),w,'-v7.3'); end
        xgrid = G.x;  ygrid = G.y;  tsl = D.ham(:);  topo = G.z;  mask = double(any(~isnan(G.data),3));  u = fullfile(k,'Timeslices'); %#ok<NASGU>
        for w = ["xgrid" "ygrid" "tsl" "topo" "mask" "t_startende" "coordtrans"], save(fullfile(u,w+".mat"),w,'-v7.3'); end
        ekle(fullfile('MultichannelGPR','processed','Timeslices'));
    end
end

function blokYaz(g,G)
if ~isfolder(g), mkdir(g); end
data = G.data;  x = G.x;  y = G.y;  t = G.t;  z = G.z;  mask = double(any(~isnan(data),3));  coordtrans = G.ct; %#ok<NASGU>
if G.birim == "m", if isnan(G.kot), t = -t; else, t = G.kot-t; end, end %#ok<NASGU>
for v = ["data" "x" "y" "z" "t" "mask" "coordtrans"], save(fullfile(g,v+".mat"),v,'-v7.3'); end
end
function r = yakinGenlik(Q,z,a)
[~,i] = min(abs(Q.x-a.x));  [~,j] = min(abs(Q.y-a.y));  h = max(1,round(.25/Q.dx));
q = z(max(1,j-h):min(end,j+h),max(1,i-h):min(end,i+h));  r = max(q(:),[],'omitnan');
end
function e = oran(Q), e = max(.08,min(1.4,(Q.y(end)-Q.y(1))/max(Q.x(end)-Q.x(1),eps))); end
function f = sekil(w,h)
f = figure('Visible','off','Color','w','Units','centimeters','Position',[1 1 w h]);  try, theme(f,'light'); catch, end
end
function ax = eks(u)
if isa(u,'matlab.ui.Figure'), ax = axes(u); else, ax = nexttile(u); end
set(ax,'FontName','Bahnschrift','FontSize',9,'Box','off','TickDir','out','TitleHorizontalAlignment','left');  ax.Title.FontWeight = 'normal';  ax.Title.FontSize = 10;
end
function spek(ax,S,c,ad)
d = S.d;  d(isnan(d)) = 0;  [f,g] = makeAmpspec(S.t,d-mean(d,1));  g = mean(g,2);  g = g/max(g);
plot(ax,f,g,'Color',c,'LineWidth',1.3,'DisplayName',ad);  i = find(g > .01,1,'last');  if ~isempty(i), xlim(ax,[0 max(f(i)*1.1,ax.XLim(1)+1)]); end
end
