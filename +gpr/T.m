function s = T(s, varargin)
% Text in the interface language. The English text is the key; translations are
% in diller/<code>.json. Extra arguments are filled in like sprintf.
S = gpr.dil('esleme');
if ~isempty(s) && isKey(S,s), s = S(s); end
if nargin > 1, s = sprintf(s,varargin{:}); end
end
