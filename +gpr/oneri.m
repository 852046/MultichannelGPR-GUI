function A = oneri(P)
% Açılan veriye göre başlangıç zinciri. Anten frekansı başlıktan ya da
% spektrumun tepesinden, t0 doğrudan dalganın varışından bulunur.
dt = P(1).t(2)-P(1).t(1);  ny = 500/dt;  son = P(1).t(end);
a = @(id,acik,varargin) struct('id',id,'acik',acik,'par',struct(varargin{:}));
if isfield(P,'birim') && P(1).birim == "m"
    A = {a('DCremoval',true) a('normalization',false)};  return
end
f = P(1).anten;
if ~(f > 0)
    d = P(1).d;  d(isnan(d)) = 0;  [fr,g] = makeAmpspec(P(1).t,d-mean(d,1));  [~,i] = max(mean(g,2));  f = max(fr(i),10);
end
yuv = @(v,b) round(v/b)*b;  ad = max(5,10^floor(log10(f))/2);
f1 = max(ad,yuv(.4*f,ad));  f2 = min(yuv(1.6*f,ad), floor(.75*ny));  f1 = min(f1,.5*f2);
t0 = round(median(arrayfun(@(q) gpr.t0Bul(q),P)),2);
dx = median(cell2mat(arrayfun(@(q) median(diff(q.x)),P,'uni',0)));  dx = max(.005,round(dx/.01)*.01);
kes = son;  if son > 60 && f >= 300, kes = max(50,yuv(.5*son,10)); end
A = {};
if any(arrayfun(@(q) numel(q.olu),P)), A{end+1} = a('izOnarim',true,'alt',2,'ust',2); end
if median([P.sivri]) > 0, A{end+1} = a('medfilt',true,'numsamp',5); end
A = [A {a('DCremoval',true) a('t0shift',true,'t0s',t0) a('bandpass',true,'fstart',f1,'fend',f2) ...
     a('removeMeanTrace',true,'meanMedian',1,'numberOfTraces',0) a('constTraceDist',true,'dist',dx) a('interpolation',true,'gap',3)}];
if kes < son, A{end+1} = a('cutTWT',true,'cutT',kes); end
A{end+1} = a('applyGain',true,'g',[0 20 35 45 50]);
end
