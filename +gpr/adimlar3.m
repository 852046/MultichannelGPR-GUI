function K = adimlar3()
% 3B blok işlemleri kataloğu (Processing_3Dblocks.m adımları + normalize3d).
p = @(k,e,b,v,a,u,s,tur) struct('k',k,'etiket',gpr.T(e),'birim',gpr.T(b),'v',{v},'alt',a,'ust',u,'adim',s,'tur',secim(tur),'not','','gorun','');
ad = @(id,isim,kat,oz,islev,ac,par) struct('id',id,'ad',gpr.T(isim),'kat',kat,'ozgun',oz,'islev',islev,'aciklama',gpr.T(ac),'par',{par});
N = 'sayi';
K = {ad('idw','Fill gaps: inverse distance','geometri',true,'idw3dblock','Fills empty cells between profiles with the weighted mean of nearby cells.',{p('r','Radius','m',.5,.01,50,.1,N) p('p','Exponent','',2,.5,10,.5,N)})
 ad('dogrusal','Fill gaps: linear','geometri',true,'linearInterpolation_3Dcube','Fills empty cells by linear interpolation.',{p('radius','Radius','m',.5,.01,50,.1,N)})
 ad('mig3','3D isochrone migration','migrasyon',true,'isochrone_mig_3d_varV','Collapses hyperboloids to their apex in three dimensions. Takes long on a large grid.',{p('v','v','m/ns',.1,.02,.3,.005,N) p('aperture','Aperture angle','°',30,2,180,5,N) p('interp','Spread first sample to neighbours','',1,0,1,1,'onay')})
 ad('zarf','Envelope','genlik',true,'envelope','Instantaneous amplitude; removes the oscillation so that objects look solid.',{})
 ad('uyum','Coherence','frekans',true,'coherence','Measures how much neighbouring traces differ; edges and discontinuities stand out.',{p('nwavelength','Window','wavelengths',1,.25,10,.25,N)})
 ad('semb','Semblance smoothing','yatay',true,'semblanceSmoothing','Keeps coherent signal in a conical window that follows the dip and suppresses scattered noise. Slow.', ...
   {p('sembwin','Window','cells',5,3,31,2,'tek') p('dtmin','Smallest dip','ns',.5,.05,20,.1,N) p('dtmax','Largest dip','ns',2,.1,50,.5,N) p('dtinc','Dip step','ns',.5,.05,10,.1,N) ...
    p('sembexp','Exponent','',2,0,10,.5,N) p('sembflag','Window shape','',1,1,2,1,'secim:Double cone|Rotating disc') p('qbal','Normalise at the end','',0,0,1,1,'onay') p('qclip','Quantile','0-1',.98,.5,1,.01,N)})
 ad('norm3','Trace normalisation','genlik',false,'normalize3d','Divides each trace by its own amplitude level.',{p('qclip','Quantile','0-1',.98,.5,1,.01,N)})
 };
K = K(:)';
end

function t = secim(t), if startsWith(t,'secim:'), t = ['secim:' gpr.T(t(7:end))]; end, end
