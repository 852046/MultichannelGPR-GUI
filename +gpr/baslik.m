function H = baslik(dosya)
% MALA .rad başlık dosyasını okur (ANAHTAR:DEĞER satırları).
H = struct();
for s = readlines(dosya)'
    i = strfind(s,":");
    if isempty(i), continue, end
    c = char(s);
    H.(matlab.lang.makeValidName(strtrim(c(1:i(1)-1)))) = strtrim(c(i(1)+1:end));
end
end
