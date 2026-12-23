function L = tani(klasor)
% Klasördeki GPR verisinin hangi cihazdan olduğunu dosya uzantılarından anlar.
% betik: '' ise arayüz doğrudan okur; doluysa özgün dönüştürme betiği çalıştırılır.
L = {};
v = @(d) say(klasor,d);
bic = @(ad,isim,n,ne,betik,aciklama) struct('bicim',ad,'ad',gpr.T(isim),'sayi',n,'birim',gpr.T(ne),'betik',{betik},'aciklama',gpr.T(aciklama));
if isfile(fullfile(klasor,'radargrams.mat'))
    L{end+1} = bic('mat','MultichannelGPR .mat',1,'data set','','radargrams.mat, x.mat, t.mat and global_coords.mat are opened directly.');
end
rad = dir(fullfile(klasor,'*.rad'));  rad = rad(~startsWith({rad.name},'.'));
if ~isempty(rad)
    kok = erase({rad.name},'.rad');
    yerel = cellfun(@(a) isfile(fullfile(klasor,[a '.corc'])),kok);  gps = cellfun(@(a) isfile(fullfile(klasor,[a '.cor'])),kok);
    if v('*.pos') > 0
        L{end+1} = bic('malaCok','MALA MIRA (rSlicer)',numel(rad),'records',{'Mala_Import/MalaProcessing.m','Mala_Import/Mala3D.m'},'Multichannel record; read with the original MALA script, which creates radargrams.mat.');  L{end}.ayar = aralik({rad.name},'_(\d+)\.rad$');
    else
        if any(yerel), L{end+1} = bic('mala','MALA single antenna, local coordinates',nnz(yerel),'profiles','','.rd3, .rad and .corc files are read directly; the files are not changed.'); end
        if any(gps),   L{end+1} = bic('malaGPS','MALA single antenna, GPS',nnz(gps),'profiles',{'Mala_Import/MalaSingle_Convert.m'},'GPS positions in the .cor file are converted to UTM with the original script.'); end
        if ~any(yerel) && ~any(gps) && v('*.rd7') > 0
            L{end+1} = bic('malaKanal','MALA, one file per channel',numel(rad),'files',{'Mala_Import/MalaProcessing_withoutGPS.m'},'Multichannel record without GPS; read with the original script.');  L{end}.ayar = aralik({rad.name},'_(\d+)_[^_]*\.rad$');
        end
    end
end
n = v('*.DZT');
if n, L{end+1} = bic('gssi','GSSI SIR',n,'profiles',{'GSSI_Import/DZT_Convert.m'},'.DZT files are converted with the original script. Make sure to choose the right instrument model.');
    if ~v('*.DZG')                          % GPS yok: betiğin GPS düzeltmeleri kapalı başlasın
        L{end}.ayar = struct('convert2utm','0','offsetGNSS_X','0','offsetGNSS_Y','0','h_GNSS','0','smooth_coords','0','coords_opt','1','removeOutliers','0','removeStartEnd','0');
        L{end}.aciklama = [L{end}.aciklama gpr.T(' There is no GPS file (.DZG), so GPS corrections are off; enter the line coordinates on the Data page after opening.')];
    end
end
if v('*.DT1')
    if isfile(fullfile(klasor,'GEOMETRY.1')) || v('*.GPS') > 0 && v('*NIC*') == 0 || v('*NIC*') == 0
        L{end+1} = bic('noggin','Sensors & Software Noggin / EKKO',v('*.DT1'),'profiles',{'SensorsSoftware_Import/Noggin_Convert.m','SensorsSoftware_Import/Noggin_Convert_withoutGPS.m'},'.HD and .DT1 files are converted with the original script. Without a GPS file, the script without GPS is used.');
        if ~v('*.GPS'), L{end}.betik = flip(L{end}.betik); end
    else
        L{end+1} = bic('spidar','Sensors & Software Spidar',v('*.DT1'),'records',{'SensorsSoftware_Import/Spidar_Processing.m'},'Multichannel record; read with the original script.');
    end
end
if v('*.iprb') || v('*.iprh')
    L{end+1} = bic('impulse','ImpulseRadar',max(v('*.iprb'),v('*.iprh')),'files',{'ImpulseRadar_Import/ImpulseRadar_Processing.m'},'.iprb and .iprh files are read with the original script.');
    p = dir(fullfile(klasor,'*.iprh'));  L{end}.ayar = aralik({p.name},'_(\d+)_A\d+\.iprh$');
    z = dilimNo(klasor);  if ~isempty(z), L{end}.ayar.utmzone = z; end
    if ~v('*.cor') && ~v('*.tsp'), L{end}.aciklama = [L{end}.aciklama gpr.T(' There is no position file (.cor or .tsp) in this folder; the original script needs one and will stop.')]; end
end
if v('*.sgy'), L{end+1} = bic('radarteam','Radarteam .sgy',v('*.sgy'),'profiles',{'Radarteam_Import/Radarteam_Convert.m'},'Radarteam SEG-Y files are converted with the original script.'); end
p = dir(fullfile(klasor,'*','*.sgy'));       % Proceq adları: ad_x_saat_x_x_LF.sgy (dışa aktarılan SEG-Y'lerle karışmasın)
p = nnz(~cellfun(@isempty,regexp({p.name},'^[^_.][^_]*_[^_]*_\d+_[^_]*_[^_]*_','once')));
if p
    L{end+1} = bic('proceq','Proceq .sgy',p,'files',{'Proceq_Import/Proceq_Convert.m'},'Proceq SEG-Y files in the subfolders are converted with the original script.');
end
if isempty(L)                                % bir alt klasörde hazır .mat olabilir
    a = dir(fullfile(klasor,'**','radargrams.mat'));
    for q = a(1:min(end,6))'
        L{end+1} = bic('altmat',[gpr.T('Subfolder: ') erase(q.folder,[klasor filesep])],1,'data set','','Contains radargrams.mat.'); %#ok<AGROW>
        L{end}.klasor = q.folder;
    end
end
end

function a = aralik(adlar, kalip)
% Betiklerin profile_min/profile_max ayarı klasördeki dosyalardan.
a = struct();  n = str2double(cellfun(@(q) q{1},regexp(adlar,kalip,'tokens','once','forceCellOutput'),'uni',0,'ErrorHandler',@(varargin) ''));
n = n(isfinite(n));  if ~isempty(n), a.profile_min = sprintf('%d',min(n));  a.profile_max = sprintf('%d',max(n)); end
end
function z = dilimNo(k)
% .cor dosyasının ilk satırındaki boylamdan UTM dilimi.
z = '';  L = dir(fullfile(k,'*.cor'));
for q = L'
    s = regexp(fileread(fullfile(k,q.name)),'([\d.]+)\s+([EW])\s','tokens','once');
    if ~isempty(s), b = str2double(s{1})*(1-2*(s{2}=='W'));  z = sprintf('%d',floor((b+180)/6)+1);  return, end
end
end

function n = say(k,d), L = dir(fullfile(k,d)); n = nnz(~startsWith({L.name},'.') & ~[L.isdir]); end
