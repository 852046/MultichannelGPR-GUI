function q = yuzde(v, p)
% NaN'ları atlayan yüzdelik (p: 0-100). Statistics Toolbox gerektirmez.
v = sort(v(isfinite(v)));
if isempty(v), q = 0; else, q = v(max(1,min(numel(v),round(p/100*numel(v))))); end
end
