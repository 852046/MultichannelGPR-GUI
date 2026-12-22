function c = hucre(x)
% jsondecode bir listeyi bazen struct dizisi, bazen hücre verir; hep hücreye çevirir.
if isempty(x), c = {}; elseif iscell(x), c = x(:)'; else, c = num2cell(x(:)'); end
end
