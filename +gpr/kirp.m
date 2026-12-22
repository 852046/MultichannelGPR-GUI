function S = kirp(S)
% Migrasyon çıktısının altındaki tümü boş satırları atar. Zincir bittikten sonra uygulanır;
% daha erken kırpmak, sonraki kazanç eğrisini özgün programdan farklı boya yayar.
if S.birim ~= "m" || ~isnan(S.kot), return, end      % topografyada bütün profiller aynı kot eksenini paylaşır
n = find(any(~isnan(S.d),2),1,'last');
if ~isempty(n) && n < size(S.d,1), S.d = S.d(1:n,:);  S.t = S.t(1:n); end
end
