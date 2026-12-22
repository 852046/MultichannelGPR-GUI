function c = b64(u)
% Hızlı base64 (matlab.net.base64encode'un matrisli eşi, ~60 kat hızlı).
persistent T
if isempty(T), T = uint8(['A':'Z' 'a':'z' '0':'9' '+/']); end
if isempty(u), c = ''; return, end
n = numel(u);  p = mod(-n,3);
u = reshape([u(:);zeros(p,1,'uint8')],3,[]);
w = uint32(u(1,:))*65536 + uint32(u(2,:))*256 + uint32(u(3,:));
q = [bitshift(w,-18); bitand(bitshift(w,-12),63); bitand(bitshift(w,-6),63); bitand(w,63)];
c = char(T(q(:)+1));  c = c(:)';
if p, c(end-p+1:end) = '='; end
end
