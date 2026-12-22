function A = ayir(A)
% Arayüzden gelen zinciri düzenler: hep hücre, parametresi eksik olana varsayılan.
persistent K id dl
if isempty(K) || ~strcmp(dl,gpr.dil()), dl = gpr.dil();  K = gpr.adimlar(); id = cellfun(@(a) a.id,K,'uni',0); end
A = gpr.hucre(A);
for i = 1:numel(A)
    j = find(strcmp(id,A{i}.id),1);
    if isempty(j), gpr.hata('gpr:adim','Unknown step: %s',A{i}.id); end
    if ~isfield(A{i},'par') || ~isstruct(A{i}.par), A{i}.par = struct(); end
    for p = [K{j}.par{:}]
        v = gpr.al(A{i}.par,p.k,p.v);
        if isnumeric(v) && ~isempty(v), v = double(v(:)'); end
        A{i}.par.(p.k) = v;
    end
    A{i}.acik = logical(gpr.al(A{i},'acik',true));  A{i}.ad = K{j}.ad;  A{i}.ozgun = K{j}.ozgun;
end
end
