function matYaz(klasor, L, t, adlar, kanal)
% MultichannelGPR'ın ortak radargram biçimi:
% radargrams.mat, x.mat, global_coords.mat, t.mat, radargrams.txt
if nargin < 5, kanal = ones(1,numel(adlar)); end
if ~isfolder(klasor), mkdir(klasor); end
radargrams    = cellfun(@(s) s.d,  L(:)', 'uni',0); %#ok<NASGU>
x             = cellfun(@(s) s.x,  L(:)', 'uni',0); %#ok<NASGU>
global_coords = cellfun(@(s) s.gc, L(:)', 'uni',0); %#ok<NASGU>
for v = ["radargrams" "x" "global_coords" "t"], save(fullfile(klasor, v+".mat"), v, '-v7.3'); end
f = fopen(fullfile(klasor,'radargrams.txt'),'wt');  c = onCleanup(@() fclose(f));
fprintf(f,'Nr.\tName\tChannel\n');
% Velocity_2D.m ve radargrams2sgy.m adın son parçasında sayı bekler; yoksa sıra numarası eklenir (gpr.oku geri siler).
sira = 1:numel(adlar);
if max(kanal) > 1, adlar = regexprep(adlar,' ch\d+$','');  [~,~,sira] = unique(adlar,'stable'); end      % kanal ayrı sütunda; aynı profilin kanalları aynı adı taşır
if ~all(cellfun(@(a) ~isempty(regexp(a,'_\d+$','once')),adlar)), adlar = arrayfun(@(i) sprintf('%s_%d',adlar{i},sira(i)),1:numel(adlar),'uni',0); end
for i = 1:numel(adlar), fprintf(f,'%d\t%s\t%d\n',i,adlar{i},kanal(i)); end
end
