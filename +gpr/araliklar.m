function a = araliklar(o, eksen)
% make_Timeslices.m ile aynı dilim sınırları. o: t_start, t_end, thick, overlap, method
b = o.t_start;  k = o.thick;  or = min(gpr.al(o,'overlap',0),k/2);
bit = min(o.t_end, eksen(end));  s = b;  e = b+k;  a = zeros(0,2);  tek = o.method > 2;
for i = 1:abs(ceil((bit-b)/(k-or)))
    if tek, a(end+1,:) = [s s]; else, a(end+1,:) = [s e]; end %#ok<AGROW>
    s = e-or;  e = s+k;
    if e > bit+1e-9, break, end             % 1e-9: 0.1 gibi adımlarda son dilim kaybolmasın
end
end
