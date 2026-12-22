function v = al(s, k, varsayilan)
% s.k varsa onu, yoksa varsayılanı verir.
if isstruct(s) && isfield(s,k) && ~isempty(s.(k)), v = s.(k); else, v = varsayilan; end
end
