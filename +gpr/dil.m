function y = dil(ne)
% Interface language. dil() returns the code ('en' unless changed); dil('tr')
% changes and remembers it. To add a language, copy diller/tr.json, name the
% file after the language code and translate the second text of each pair.
persistent kod S L
yer = fullfile(fileparts(fileparts(mfilename('fullpath'))),'diller');
if isempty(kod), kod = getpref('GPRArayuz','dil','en');  S = []; end
if nargin && ~any(strcmp(ne,{'liste','sozluk','esleme'}))
    kod = char(ne);  S = [];  setpref('GPRArayuz','dil',kod);
end
if isempty(S)
    f = fullfile(yer,[kod '.json']);  L = {};
    if isfile(f), L = jsondecode(fileread(f,'Encoding','UTF-8')); else, kod = 'en'; end
    S = containers.Map('KeyType','char','ValueType','char');
    for i = 1:numel(L), S(L{i}{1}) = L{i}{2}; end
end
if ~nargin, ne = ''; end
switch ne
    case 'liste',  d = dir(fullfile(yer,'*.json'));  y = [{'en'} erase({d.name},'.json')];
    case 'sozluk', y = L;
    case 'esleme', y = S;
    otherwise,     y = kod;
end
end
