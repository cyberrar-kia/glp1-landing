/* Amaka, Tier 1: the official image, never redrawn. One WebGL pass warps it with smooth weight maps
   (R head about the neck, G presenting forearm about the elbow, B hanging braids) plus breathing.
   Draws into a full-stage canvas that the 2D compositor places in its layer order. */
class AmakaGL {
  constructor(img, wts, W = 1080, H = 1920) {
    const c = this.canvas = document.createElement('canvas'); c.width = W; c.height = H; this.W = W; this.H = H;
    const gl = this.gl = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
    if (!gl) throw new Error('WebGL unavailable');
    const vs = `attribute vec2 a; varying vec2 p; uniform vec2 res;
      void main(){ p = vec2((a.x*.5+.5)*res.x, (1.-(a.y*.5+.5))*res.y); gl_Position = vec4(a,0.,1.); }`;
    const fs = `precision highp float; varying vec2 p;
      uniform sampler2D img, wts; uniform vec3 xf; uniform float th, ta, sw, br, alpha;
      uniform vec3 clip; uniform vec2 fade;
      vec2 rot(vec2 q, vec2 c, float a){ float s=sin(a), co=cos(a); q-=c; return vec2(co*q.x-s*q.y, s*q.x+co*q.y)+c; }
      void main(){
        vec2 q = (p - xf.xy) / xf.z * 1024.;
        q.y = 1024. - (1024. - q.y) / br;
        vec4 w = texture2D(wts, clamp(q/1024., 0., 1.));
        q = rot(q, vec2(640., 470.), -th * w.r);
        q = rot(q, vec2(365., 935.), -ta * w.g);
        q.x -= sw * w.b;
        vec2 uv = q / 1024.;
        vec4 col = texture2D(img, uv);
        if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) col = vec4(0.);
        float k = alpha;
        if (clip.z > 0.) k *= clamp(clip.z - length(p - clip.xy) + .5, 0., 1.);
        if (fade.y > fade.x) k *= 1. - smoothstep(fade.x, fade.y, p.y);
        gl_FragColor = col * k;
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = this.pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = (im, unit, premul, mip) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    };
    tex(img, 0, true, true); tex(wts, 1, false, false);
    const U = n => gl.getUniformLocation(pr, n);
    this.u = { img: U('img'), wts: U('wts'), xf: U('xf'), th: U('th'), ta: U('ta'), sw: U('sw'), br: U('br'), alpha: U('alpha'), clip: U('clip'), fade: U('fade'), res: U('res') };
    gl.uniform1i(this.u.img, 0); gl.uniform1i(this.u.wts, 1); gl.uniform2f(this.u.res, W, H);
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
  }
  /* o: x0,y0 = top-left of the 1024 frame on stage, size = its width on stage; th/ta in degrees;
     sw braid sway in source px; br breath scale; clip [cx,cy,r] or null; fade [y0,y1] or null */
  draw(o) {
    const gl = this.gl, u = this.u, D = Math.PI / 180;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(u.xf, o.x0, o.y0, o.size);
    gl.uniform1f(u.th, (o.th || 0) * D); gl.uniform1f(u.ta, (o.ta || 0) * D); gl.uniform1f(u.sw, o.sw || 0);
    gl.uniform1f(u.br, o.br || 1); gl.uniform1f(u.alpha, o.alpha === undefined ? 1 : o.alpha);
    const c = o.clip || [0, 0, -1]; gl.uniform3f(u.clip, c[0], c[1], c[2]);
    const f = o.fade || [0, 0]; gl.uniform2f(u.fade, f[0], f[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.canvas;
  }
}
