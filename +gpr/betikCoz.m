function [B, ham] = betikCoz(dosya)
% Özgün bir betiğin "DO NOT CHANGE" satırından önceki ayarlarını okur.
% B: hücre; k (ad), v (yazıldığı gibi metin), ac (açıklama), tur, bas/son (metindeki yeri)
f = fopen(dosya,'r','n','UTF-8');  ham = fread(f,'*char')';  fclose(f);
son = regexpi(ham,'%[^\n]*do\s+not\s+change[^\n]*','once');
if isempty(son), son = regexpi(ham,'%\s*-{20,}[^\n]*\n[^\n]*\n*\s*(warning|%\s*get)','once'); end
if isempty(son), son = 1; end
ust = ham(1:son-1);
[a,b,tk] = regexp(ust,'(?<=^|\n)[ \t]*([A-Za-z]\w*)[ \t]*=[ \t]*(\[[^\]]*\]|\{[^}]*\}|''[^''\n]*''|[^;%\n=][^;%\n]*?)[ \t]*(?=;|%|\r|\n|$)','start','end','tokenExtents');
B = {};
for i = 1:numel(a)
    k = ust(tk{i}(1,1):tk{i}(1,2));  v = ust(tk{i}(2,1):tk{i}(2,2));
    sat = regexp(ust(b(i)+1:end),'^;?[ \t]*(%[^\n]*)?((\r?\n)[ \t]*%[^\n]*)*','match','once');
    ac = strtrim(regexprep(regexprep(sat,'^;',''),'(^|\n)[ \t]*%+[ \t]*','$1'));  ac = regexprep(ac,'\r','');
    ac = strtrim(regexprep(ac,'\n?[-=]{6,}[^\n]*',''));
    if startsWith(strtrim(ust(max(1,tk{i}(1,1)-1))),'%'), continue, end
    tur = 'metin';
    if startsWith(v,''''), tur = 'yazi';
    elseif ~isempty(regexp(v,'^-?[\d.]+(e-?\d+)?$','once')), tur = 'sayi'; end
    if strcmp(tur,'sayi') && any(strcmp(v,{'0','1'})) && ~isempty(regexpi(ac,'=\s*[01]\b|yes|no\b|if =','once')) && isempty(regexp(ac,'=\s*[2-9]','once')), tur = 'onay'; end
    B{end+1} = struct('k',k,'v',v,'ac',ac,'tur',tur,'bas',tk{i}(2,1),'son',tk{i}(2,2)); %#ok<AGROW>
end
end
