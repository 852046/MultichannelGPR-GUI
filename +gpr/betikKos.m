function R = betikKos(kok, bagil, D, o)
% Özgün betiğin ayarları değiştirilmiş bir kopyasını ayrı bir MATLAB'de çalıştırır.
% Özgün dosya değişmez. D: ad -> metin. o.klasor doluysa klasör sorusu kendiliğinden yanıtlanır;
% o.gizli true ise pencere simge durumunda açılır ve iş bitince kapanır.
dosya = fullfile(kok,strrep(bagil,'/',filesep));  [B,s] = gpr.betikCoz(dosya);
for i = numel(B):-1:1
    if isfield(D,B{i}.k), s = [s(1:B{i}.bas-1) char(D.(B{i}.k)) s(B{i}.son+1:end)]; end
end
% MalaProcessing*.m, info'yu sildikten sonra kanal listesini yazarken yeniden ister; hata yutulur, liste eksik kalır. Kopyada silinmez.
if contains(s,'unique(info(3,:))'), s = regexprep(s,'(?<=\n)[ \t]*clear info;',''); end
[yer,ad] = fileparts(dosya);  no = char(datetime('now','Format','HHmmss_SSS'));
R.is = fullfile(tempdir,'GPR_Arayuz_isler',[ad '_' no]);  mkdir(R.is);
ka = ['gprk_' ad];  yaz(fullfile(R.is,[ka '.m']),s);
if ~isempty(gpr.al(o,'klasor',''))
    yaz(fullfile(R.is,'uigetdir.m'),sprintf('function d = uigetdir(varargin)\n%% Arayüzde seçilen klasör\nd = ''%s'';\nend\n',strrep(o.klasor,'''','''''')));
end
q = @(p) strrep(p,'''','''''');  gizli = gpr.al(o,'gizli',false);
yaz(fullfile(R.is,'gprk_basla.m'),sprintf(['function gprk_basla()\n' ...
  'is = ''%s'';  addpath(is);  diary(fullfile(is,''gunluk.txt''));\n' ...
  '%s\n' ...
  'durum(is,''calisiyor'');  cd(''%s'');  %s\n' ...
  'try\n    evalin(''base'',''%s'');  durum(is,''bitti'');\n' ...
  'catch h\n    disp(getReport(h,''extended'',''hyperlinks'',''off''));  durum(is,[''hata: '' h.message]);\n    %s\nend\n' ...
  'diary off;  drawnow;  pause(1);\n%s\nend\n' ...
  'function durum(is,m), f = fopen(fullfile(is,''durum.txt''),''wt'',''n'',''UTF-8''); fprintf(f,''%%s'',m); fclose(f); end\n'], ...
  q(R.is),kos(gizli,'',['try, f = figure(''Name'',''' gpr.T('Preparing') '''); drawnow; pause(3); close(f); catch, end']),q(yer),kos(gizli,'set(0,''DefaultFigureVisible'',''off'');',''),ka,kos(gizli,'',['uiwait(errordlg(h.message,''' gpr.T('Script stopped') '''));']), ...
  kos(gizli,'exit force',['while ~isempty(findall(0,''type'',''figure'')), pause(.5); end' newline 'exit force'])));
yaz(fullfile(R.is,'durum.txt'),'aciliyor');
m = fullfile(matlabroot,'bin','matlab.exe');  if ~ispc, m = fullfile(matlabroot,'bin','matlab'); end
if gizli, kip = sprintf('-batch "addpath(''%s''); gprk_basla"',q(R.is));
else, kip = sprintf('-nosplash -nodesktop -r "addpath(''%s''); gprk_basla"',q(R.is)); end
kck = '/min';  if ~gizli && contains(s,'input('), kck = ''; end          % komut penceresinden yanıt isteyen betik görünür açılır
if ispc, system(sprintf('start "" %s "%s" %s',kck,m,kip)); else, system(sprintf('"%s" %s &',m,kip)); end
R.ad = ad;  R.zaman = no;
end
function yaz(f,s), h = fopen(f,'wt','n','UTF-8'); fwrite(h,unicode2native(strrep(s,char(13),''),'UTF-8')); fclose(h); end
function v = kos(k,a,b), if k, v = a; else, v = b; end, end
