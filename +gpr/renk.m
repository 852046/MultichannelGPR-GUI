function c = renk(ad)
% Radargram ve dilim renk skalaları; arayuz/cizim.js içindeki duraklarla aynıdır.
switch char(ad)
    case 'gri',      h = {'000000','ffffff'};                      % eksi: siyah, artı: beyaz
    case 'griters',  h = {'ffffff','000000'};
    case 'toprak',   h = {'0f3d46','5f9aa3','f3f1ea','c98b4e','6b2f14'};
    case 'kirmizimavi', h = {'17417f','7fa8d0','f7f7f5','e58f6c','99141f'};
    case 'gley',     h = {'f2f0e4','c9d8c5','7fb0a4','2c7f86','0f4651','07191f'};
    case 'kor',      h = {'10181a','43324a','8f3a4f','d95a34','f5b23c','fdf5cf'};
    case 'viridis',  h = {'440154','3b528b','21918c','5ec962','fde725'};
    case 'turbo',    c = turbo(256); return
    otherwise,       h = {'000000','ffffff'};
end
a = cell2mat(cellfun(@(q) sscanf(q,'%2x')'/255,h(:),'uni',0));
c = interp1(linspace(0,1,size(a,1)),a,linspace(0,1,256));
end
