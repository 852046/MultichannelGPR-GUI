function S = isle(P, A, son, bag)
% P profiline A zincirini (istenirse son. adıma kadar) uygular.
A = gpr.ayir(A);
if nargin < 3 || isempty(son), son = numel(A); end
if nargin < 4, bag = struct('k',1); end
S = gpr.ham(P);
for i = 1:son, S = gpr.adimUygula(S, A{i}, bag); end
S = gpr.kirp(S);
end
