function S = ham(P)
% Profilin işlenmemiş durumu.
S = struct('d',P.d,'t',P.t(:)','x',P.x(:)','gc',P.gc,'birim',"ns",'kot',NaN);
if isfield(P,'birim') && P.birim == "m", S.birim = "m"; end
end
