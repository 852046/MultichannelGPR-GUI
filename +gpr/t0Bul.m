function t0 = t0Bul(P)
% Ortalama izde doğrudan dalganın ilk varışı: genliğin tepe değerin %5'ini ilk aştığı an.
d = medfilt(P.d(:,~all(P.d==0,1) & ~any(isnan(P.d),1)), 5);
if isempty(d), t0 = 0; return, end
m = mean(d,2);  m = m - mean(m(1:min(20,end)));
i = find(abs(m) > 0.05*max(abs(m)), 1);
t0 = 0;  if ~isempty(i), t0 = round(P.t(i),2); end
end
