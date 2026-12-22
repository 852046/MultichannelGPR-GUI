function hata(id, varargin)
% error() with a translated message.
throwAsCaller(MException(id,'%s',gpr.T(varargin{:})));
end
