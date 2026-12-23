function kok = yolKur()
% Finds the MultichannelGPR folder and puts its function folders on the path.
% The original program is not modified; only its functions are called.
% Search order: around this folder (if it was unpacked inside the program), next to it, one level further out, the folder chosen
% last time. If nothing is found, the user is asked once.
bu = fileparts(fileparts(mfilename('fullpath')));  a = fileparts(bu);  b = fileparts(a);
aday = [tam(bu); tam(a); bul(a); bul(b)];
if isempty(aday), aday = tam(getpref('GPRArayuz','mcgpr','')); end
if isempty(aday) && ~batchStartupOptionUsed
    s = uigetdir(a,gpr.T('Choose the MultichannelGPR folder'));
    if ischar(s), aday = [tam(s); bul(s)]; end
    if ~isempty(aday), setpref('GPRArayuz','mcgpr',aday{1}); end
end
if isempty(aday)
    gpr.hata('gpr:yol','The MultichannelGPR folder was not found. Download it from github.com/tinawunderlich/MultichannelGPR and put it next to this folder.');
end
kok = aday{1};
addpath(fullfile(kok,'Processing'), fullfile(kok,'Subfunctions'), ...
        fullfile(kok,'Migration'), fullfile(kok,'Export_Import'));
end

function L = bul(k)
d = [dir(fullfile(k,'MultichannelGPR*','Processing','DCremoval.m')); ...
     dir(fullfile(k,'*','MultichannelGPR*','Processing','DCremoval.m'))];
L = cellfun(@fileparts,{d.folder}','uni',0);
end
function L = tam(k)
L = {};  if ischar(k) && isfile(fullfile(k,'Processing','DCremoval.m')), L = {k}; end
end
