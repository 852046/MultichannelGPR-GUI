function disinda = ayarYaz(dosya, A, kok)
% Zinciri MultichannelGPR'ın Processing.m betiğinin okuduğu settings.txt
% biçiminde yazar. Dönen liste: bu biçimde karşılığı olmayan açık adımlar.
A = gpr.ayir(A);  A = A(cellfun(@(a) a.acik,A));
if nargin < 3, kok = ''; end
tum = {'DCremoval','bandpass','medfilt','medfilt_x','constTraceDist','reduceNumberOfSamples', ...
       'cutTWT','t0correction','t0shift','t0Threshold','sphericalDivergence','attenuationCorrection', ...
       'normalization','removeMeanTrace','makeAmpSpec','turnProfiles','exchange_x_y','kHighpass', ...
       'interpolation','helmertTransformation','migration','topomigration','applyGain'};
var = struct('bandpass','fstart 100|fend 600','medfilt','numsamp 3','medfilt_x','numsamp_x 3|tstart_x 0','constTraceDist','dist 0.02', ...
    'reduceNumberOfSamples','n 2','cutTWT','cutT 80','t0correction','t0 5','t0shift','t0s 5','t0Threshold','threshold 1000', ...
    'attenuationCorrection','sigma 0.002|eps 15','normalization','qclip 0.98','removeMeanTrace','meanMedian 1|numberOfTraces 0', ...
    'kHighpass','kcutoff 0.1','interpolation','gap 3','helmertTransformation','coordsfile coords.txt', ...
    'migration','vfile_mig vgrid.mat|aperture_mig 30|verbose_mig 1', ...
    'topomigration','topofile topo.mat|vfile_topomig vgrid.mat|aperture_topomig 30|flag 1|verbose_topomig 1|zmin -2|zmax 0','applyGain','g -20 0 10 15 20');
id = cellfun(@(a) a.id,A,'uni',0);  oz = cellfun(@(a) a.ozgun,A);
[~,ilk] = unique(id,'stable');  yinele = setdiff(1:numel(id),ilk);       % biçim her adımı bir kez tutar
disinda = cellfun(@(a) a.ad,A(~oz | ismember(1:numel(id),yinele)),'uni',0);
gec = intersect(find(oz),ilk);  sira = zeros(1,numel(tum));
for n = 1:numel(gec), sira(strcmp(tum,id{gec(n)})) = n; end
f = fopen(dosya,'wt','n','UTF-8');  c = onCleanup(@() fclose(f));
for i = 1:numel(tum)
    fprintf(f,'do_%s %d\n',tum{i},sira(i));
    if isfield(var,tum{i})
        j = find(strcmp(id,tum{i}),1);
        for s = split(string(var.(tum{i})),'|')'
            w = split(s,' ');  k = char(w(1));  v = char(join(w(2:end),' '));
            if ~isempty(j) && isfield(A{j}.par,k) && isnumeric(A{j}.par.(k)) && ~isempty(A{j}.par.(k))
                q = A{j}.par.(k);  if startsWith(k,'numsamp'), q = round(q)+(mod(round(q),2)==0); end
                if strcmp(k,'g') && numel(q) ~= 5                  % Processing.m tam 5 kazanç noktası okur
                    e = q(:)';  if isscalar(e), e = [e e]; end, q = interp1(linspace(0,1,numel(e)),e,linspace(0,1,5));
                    if ~ismember(numel(e),[2 3]), disinda{end+1} = [A{j}.ad gpr.T(' (written approximately: the script reads 5 points)')]; end %#ok<AGROW>
                end
                if strcmp(k,'threshold'), disinda{end+1} = [A{j}.ad gpr.T(' (written, but Processing.m cannot read this setting)')]; end %#ok<AGROW>
                v = strtrim(sprintf(' %.10g',q));
            elseif strcmp(k,'coordsfile') && ~isempty(j) && isfile(A{j}.par.coordsfile)
                [~,a,b] = fileparts(A{j}.par.coordsfile);  v = [a b];  if ~isempty(kok), copyfile(A{j}.par.coordsfile,fullfile(kok,v)); end
            end
            fprintf(f,'%s %s\n',k,v);
        end
    end
    fprintf(f,'\n');
end
end
