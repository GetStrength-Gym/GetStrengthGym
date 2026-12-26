function handler(event) {
  var request = event.request;
  var uri = request.uri.replace(/^[\/\\]+/, '/'); // normalise leading slashes and backslashes: //x -> /x
  var host = request.headers.host && request.headers.host.value;
  if (host && host.toLowerCase().indexOf('www.') === 0) {  // www.x/p -> 301 https://x/p
    return { statusCode: 301, statusDescription: 'Moved Permanently',
             headers: { location: { value: 'https://' + host.slice(4) + uri +
                                           queryString(request.querystring) } } };
  }
  if (uri.endsWith('/')) {                       // /about/ -> /about/index.html
    request.uri = uri + 'index.html';
    return request;
  }
  if (uri.split('/').pop().indexOf('.') === -1) { // /about -> 301 /about/
    return { statusCode: 301, statusDescription: 'Moved Permanently',
             headers: { location: { value: uri + '/' +
                                           queryString(request.querystring) } } };
  }
  return request;                                 // assets pass through
}

// Rebuilds "?a=1&b=2&b=3" from CloudFront's querystring object.
// Assumes CloudFront hands over names and values still percent-encoded as the
// viewer sent them, so they are joined back unchanged rather than re-encoded
// (re-encoding would turn %20 into %2520). A bare "?flag" arrives with an empty
// value and comes back as "flag=".
function queryString(qs) {
  var parts = [];
  for (var name in qs) {
    var values = qs[name].multiValue || [qs[name]];
    for (var i = 0; i < values.length; i++) {
      parts.push(name + '=' + values[i].value);
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}
