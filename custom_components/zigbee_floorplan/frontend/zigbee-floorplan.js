var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,ee=globalThis,te=ee.trustedTypes,ne=te?te.emptyScript:``,re=ee.reactiveElementPolyfillSupport,ie=(e,t)=>e,h={toAttribute(e,t){switch(t){case Boolean:e=e?ne:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ae=(e,t)=>!l(e,t),oe={attribute:!0,type:String,converter:h,reflect:!1,useDefault:!1,hasChanged:ae};Symbol.metadata??=Symbol(`metadata`),ee.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var g=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=oe){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??oe}static _$Ei(){if(this.hasOwnProperty(ie(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ie(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ie(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?h:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?h:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ae)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};g.elementStyles=[],g.shadowRootOptions={mode:`open`},g[ie(`elementProperties`)]=/* @__PURE__ */ new Map,g[ie(`finalized`)]=/* @__PURE__ */ new Map,re?.({ReactiveElement:g}),(ee.reactiveElementVersions??=[]).push(`2.1.2`);var se=globalThis,ce=e=>e,le=se.trustedTypes,ue=le?le.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,de=`$lit$`,_=`lit$${Math.random().toFixed(9).slice(2)}$`,fe=`?`+_,pe=`<${fe}>`,v=document,me=()=>v.createComment(``),he=e=>e===null||typeof e!=`object`&&typeof e!=`function`,ge=Array.isArray,_e=e=>ge(e)||typeof e?.[Symbol.iterator]==`function`,ve=`[ 	
\f\r]`,ye=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,be=/-->/g,xe=/>/g,Se=RegExp(`>|${ve}(?:([^\\s"'>=/]+)(${ve}*=${ve}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),Ce=/'/g,we=/"/g,Te=/^(?:script|style|textarea|title)$/i,Ee=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),y=Ee(1),b=Ee(2),x=Symbol.for(`lit-noChange`),S=Symbol.for(`lit-nothing`),De=/* @__PURE__ */ new WeakMap,Oe=v.createTreeWalker(v,129);function ke(e,t){if(!ge(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ue===void 0?t:ue.createHTML(t)}var Ae=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=ye;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===ye?c[1]===`!--`?o=be:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=Se):(Te.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=Se):o=xe:o===Se?c[0]===`>`?(o=i??ye,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?Se:c[3]===`"`?we:Ce):o===we||o===Ce?o=Se:o===be||o===xe?o=ye:(o=Se,i=void 0);let d=o===Se&&e[t+1].startsWith(`/>`)?` `:``;a+=o===ye?n+pe:l>=0?(r.push(s),n.slice(0,l)+de+n.slice(l)+_+d):n+_+(l===-2?t:d)}return[ke(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},je=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ae(t,n);if(this.el=e.createElement(l,r),Oe.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=Oe.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(de)){let t=u[o++],n=i.getAttribute(e).split(_),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Ie:r[1]===`?`?Le:r[1]===`@`?Re:Fe}),i.removeAttribute(e)}else e.startsWith(_)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(Te.test(i.tagName)){let e=i.textContent.split(_),t=e.length-1;if(t>0){i.textContent=le?le.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],me()),Oe.nextNode(),c.push({type:2,index:++a});i.append(e[t],me())}}}else if(i.nodeType===8){if(i.data===fe)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(_,e+1))!==-1;)c.push({type:7,index:a}),e+=_.length-1}}a++}}static createElement(e,t){let n=v.createElement(`template`);return n.innerHTML=e,n}};function Me(e,t,n=e,r){if(t===x)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=he(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=Me(e,i._$AS(e,t.values),i,r)),t}var Ne=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??v).importNode(t,!0);Oe.currentNode=r;let i=Oe.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Pe(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new ze(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=Oe.nextNode(),a++)}return Oe.currentNode=v,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Pe=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=S,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=Me(this,e,t),he(e)?e===S||e==null||e===``?(this._$AH!==S&&this._$AR(),this._$AH=S):e!==this._$AH&&e!==x&&this._(e):e._$litType$===void 0?e.nodeType===void 0?_e(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==S&&he(this._$AH)?this._$AA.nextSibling.data=e:this.T(v.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=je.createElement(ke(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Ne(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=De.get(e.strings);return t===void 0&&De.set(e.strings,t=new je(e)),t}k(t){ge(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(me()),this.O(me()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ce(e).nextSibling;ce(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Fe=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=S,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=S}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=Me(this,e,t,0),a=!he(e)||e!==this._$AH&&e!==x,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=Me(this,r[n+o],t,o),s===x&&(s=this._$AH[o]),a||=!he(s)||s!==this._$AH[o],s===S?e=S:e!==S&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===S?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Ie=class extends Fe{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===S?void 0:e}},Le=class extends Fe{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==S)}},Re=class extends Fe{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=Me(this,e,t,0)??S)===x)return;let n=this._$AH,r=e===S&&n!==S||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==S&&(n===S||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},ze=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Me(this,e)}},Be={M:de,P:_,A:fe,C:1,L:Ae,R:Ne,D:_e,V:Me,I:Pe,H:Fe,N:Le,U:Re,B:Ie,F:ze},Ve=se.litHtmlPolyfillSupport;Ve?.(je,Pe),(se.litHtmlVersions??=[]).push(`3.3.3`);var He=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Pe(t.insertBefore(me(),e),e,void 0,n??{})}return i._$AI(e),i},Ue=globalThis,C=class extends g{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=He(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return x}};C._$litElement$=!0,C.finalized=!0,Ue.litElementHydrateSupport?.({LitElement:C});var We=Ue.litElementPolyfillSupport;We?.({LitElement:C}),(Ue.litElementVersions??=[]).push(`4.2.2`);var Ge={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ke=e=>(...t)=>({_$litDirective$:e,values:t}),qe=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:Je}=Be,Ye=e=>e,Xe=()=>document.createComment(``),Ze=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new Je(r.insertBefore(Xe(),i),r.insertBefore(Xe(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=Ye(e).nextSibling;Ye(r).insertBefore(e,i),e=t}}}return n},w=(e,t,n=e)=>(e._$AI(t,n),e),Qe={},$e=(e,t=Qe)=>e._$AH=t,et=e=>e._$AH,tt=e=>{e._$AR(),e._$AA.remove()},nt=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},T=Ke(class extends qe{constructor(e){if(super(e),e.type!==Ge.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=et(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=w(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=w(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=w(i[d],a[m]),Ze(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=w(i[f],a[p]),Ze(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=nt(o,p,m),u=nt(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=Ze(e,i[d]);w(t,a[p]),c[p]=t}else c[p]=w(n,a[p]),Ze(e,i[d],n),i[t]=null;p++}else tt(i[f]),f--}else tt(i[d]),d++;for(;p<=m;){let t=Ze(e,c[m+1]);w(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&tt(e)}return this.ut=o,$e(e,c),x}}),rt=1e-9,E=(e,t)=>({x:e.x+t.x,y:e.y+t.y}),D=(e,t)=>({x:e.x-t.x,y:e.y-t.y}),it=(e,t)=>({x:e.x*t,y:e.y*t}),O=(e,t)=>Math.hypot(e.x-t.x,e.y-t.y),k=(e,t,n)=>({x:e.x+(t.x-e.x)*n,y:e.y+(t.y-e.y)*n}),at=(e,t,n)=>(t.x-e.x)*(n.y-e.y)-(t.y-e.y)*(n.x-e.x);function ot(e,t,n,r){let i=t.x-e.x,a=t.y-e.y,o=r.x-n.x,s=r.y-n.y,c=i*s-a*o;if(Math.abs(c)<rt)return null;let l=((n.x-e.x)*s-(n.y-e.y)*o)/c,u=((n.x-e.x)*a-(n.y-e.y)*i)/c;return l<-1e-9||l>1.000000001||u<-1e-9||u>1.000000001?null:{x:e.x+l*i,y:e.y+l*a,t:l,u}}function A(e,t,n){let r=n.x-t.x,i=n.y-t.y,a=r*r+i*i,o=a<rt?0:Math.max(0,Math.min(1,((e.x-t.x)*r+(e.y-t.y)*i)/a));return{x:t.x+o*r,y:t.y+o*i,t:o}}function st(e,t,n){return O(e,A(e,t,n))}function j(e,t){let n=!1;for(let r=0,i=t.length-1;r<t.length;i=r++){let a=t[r],o=t[i];a.y>e.y!=o.y>e.y&&e.x<(o.x-a.x)*(e.y-a.y)/(o.y-a.y)+a.x&&(n=!n)}return n}function M(e){let t=0;for(let n=0,r=e.length-1;n<e.length;r=n++)t+=(e[r].x+e[n].x)*(e[r].y-e[n].y);return Math.abs(t)/2}function ct(e){let t=0,n=0;for(let r of e)t+=r.x,n+=r.y;return{x:t/e.length,y:n/e.length}}function lt(e){let t=e.openings;if(!t?.length)return[{a:e.a,b:e.b}];let n=O(e.a,e.b);if(n<=rt)return[{a:e.a,b:e.b}];let r=t.map(e=>{let t=e.width/2/n;return[Math.max(0,e.offset-t),Math.min(1,e.offset+t)]}).sort((e,t)=>e[0]-t[0]),i=[],a=0;for(let[t,n]of r)t>a&&i.push({a:k(e.a,e.b,a),b:k(e.a,e.b,t)}),a=Math.max(a,n);return a<1&&i.push({a:k(e.a,e.b,a),b:e.b}),i}function ut(e,t,n,r=12){if(!n)return[e,t];let i=[];for(let a=0;a<=r;a++){let o=a/r,s=1-o;i.push({x:s*s*e.x+2*s*o*n.x+o*o*t.x,y:s*s*e.y+2*s*o*n.y+o*o*t.y})}return i[0]=e,i[r]=t,i}var dt=(e,t,n)=>({x:.25*e.x+.5*n.x+.25*t.x,y:.25*e.y+.5*n.y+.25*t.y}),ft=(e,t,n)=>({x:2*n.x-(e.x+t.x)/2,y:2*n.y-(e.y+t.y)/2});function pt(e,t,n,r,i){if(t.x===r.x&&t.y===r.y&&n.x===i.x&&n.y===i.y)return e;let a=D(i,r);if(Math.hypot(a.x,a.y)<=1e-9)return;let o=D(n,t),s=o.x*o.x+o.y*o.y;if(s<=1e-18)return;let c=D(e,t),l=(c.x*o.x+c.y*o.y)/s,u=(o.x*c.y-o.y*c.x)/s;return{x:r.x+l*a.x-u*a.y,y:r.y+l*a.y+u*a.x}}function mt(e){let t=0;for(let n=1;n<e.length;n++)t+=O(e[n-1],e[n]);return t}function N(e){return ut(e.a,e.b,e.curve)}var ht=.1;function gt(e,t){if(typeof e!=`number`||!Number.isFinite(e))return;let n=Math.min(20,Math.max(ht,e));return n>=t?void 0:n}function _t(e,t){return e.height!==void 0&&e.height<t.height?e.height:null}function vt(e,t){let n=_t(e,t);if(n===null)return null;let r=Math.round(n*100)/100,i=Math.abs(r*10-Math.round(r*10))<1e-9;return`h ${r.toFixed(i?1:2)} m`}function yt(e){return e.curve?[N(e)]:lt(e).map(e=>[e.a,e.b])}function P(e){if(!e.curves?.some(e=>e))return e.points;let t=e.points.length,n=[];for(let r=0;r<t;r++){let i=ut(e.points[r],e.points[(r+1)%t],e.curves[r]);for(let e=0;e<i.length-1;e++)n.push(i[e])}return n}function bt(e,t){let n=O(e.a,e.b);if(n<=rt||t.swing===`none`)return null;let r={x:(e.b.x-e.a.x)/n,y:(e.b.y-e.a.y)/n},i=t.flip?-1:1;return{x:-r.y*i,y:r.x*i}}function xt(e,t){let n=O(e.a,e.b);if(n<=rt)return null;let r=t.width/2/n,i=k(e.a,e.b,Math.max(0,t.offset-r)),a=k(e.a,e.b,Math.min(1,t.offset+r)),o=bt(e,t);if(!o)return{jambs:[i,a],swing:null};let s=t.swing===`right`?i:a,c=t.swing===`right`?a:i,l=O(i,a),u=E(s,it(o,l)),d=+(at(s,c,u)>0);return{jambs:[i,a],swing:{hinge:s,leafEnd:u,arcStart:c,radius:l,sweep:d}}}var St=[`→`,`↘`,`↓`,`↙`,`←`,`↖`,`↑`,`↗`];function Ct(e){return St[(Math.round(Math.atan2(e.y,e.x)/(Math.PI/4))%8+8)%8]}function wt(e,t,n={x:0,y:0}){let r=P(e).map(e=>E(e,n));if(e.labelPos){let t=E(e.labelPos,n);return j(t,r)?t:ct(r)}let i=Tt(r),a={x:i.minX+10/t,y:i.minY+18/t};return j(a,r)?a:ct(r)}function Tt(e){if(!e.length)return null;let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a of e)a.x<t&&(t=a.x),a.y<n&&(n=a.y),a.x>r&&(r=a.x),a.y>i&&(i=a.y);return{minX:t,minY:n,maxX:r,maxY:i}}function Et(e,t){return e?t?{minX:Math.min(e.minX,t.minX),minY:Math.min(e.minY,t.minY),maxX:Math.max(e.maxX,t.maxX),maxY:Math.max(e.maxY,t.maxY)}:e:t}var Dt=e=>({x:(e.minX+e.maxX)/2,y:(e.minY+e.maxY)/2}),Ot=`M4.93,4.93C3.12,6.74 2,9.24 2,12C2,14.76 3.12,17.26 4.93,19.07L6.34,17.66C4.89,16.22 4,14.22 4,12C4,9.79 4.89,7.78 6.34,6.34L4.93,4.93M19.07,4.93L17.66,6.34C19.11,7.78 20,9.79 20,12C20,14.22 19.11,16.22 17.66,17.66L19.07,19.07C20.88,17.26 22,14.76 22,12C22,9.24 20.88,6.74 19.07,4.93M7.76,7.76C6.67,8.85 6,10.35 6,12C6,13.65 6.67,15.15 7.76,16.24L9.17,14.83C8.45,14.11 8,13.11 8,12C8,10.89 8.45,9.89 9.17,9.17L7.76,7.76M16.24,7.76L14.83,9.17C15.55,9.89 16,10.89 16,12C16,13.11 15.55,14.11 14.83,14.83L16.24,16.24C17.33,15.15 18,13.65 18,12C18,10.35 17.33,8.85 16.24,7.76M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10Z`,kt=`M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z`,At=`M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16`,jt=`M14 20H6V6H14M14.67 4H13V2H7V4H5.33C4.6 4 4 4.6 4 5.33V20.67C4 21.4 4.6 22 5.33 22H14.67C15.4 22 16 21.4 16 20.67V5.33C16 4.6 15.4 4 14.67 4M21 7H19V13H21V8M21 15H19V17H21V15Z`,Mt=`M7 14C8.66 14 10 12.66 10 11C10 9.34 8.66 8 7 8C5.34 8 4 9.34 4 11C4 12.66 5.34 14 7 14M7 10C7.55 10 8 10.45 8 11C8 11.55 7.55 12 7 12C6.45 12 6 11.55 6 11C6 10.45 6.45 10 7 10M19 7H11V15H3V5H1V20H3V17H21V20H23V11C23 8.79 21.21 7 19 7M21 15H13V9H19C20.1 9 21 9.9 21 11Z`,Nt=`M15.9,18.5L21.9,20.1L21.5,22L12.1,19.5L2.7,22L2.2,20.1L8.2,18.5L2.1,16.9L2.6,15L12,17.5L21.4,15L21.9,16.9L15.9,18.5M16.07,7.92C15.91,7.7 15.71,7.5 15.5,7.33C15.05,6.9 14.5,6.59 14.06,6.13C13,5.08 12.79,3.34 13.44,2C12.79,2.17 12.18,2.54 11.67,2.95C9.84,4.46 9.11,7.1 10,9.38C10,9.45 10.04,9.53 10.04,9.62C10.04,9.78 9.93,9.92 9.79,10C9.63,10.05 9.46,10 9.33,9.9C9.28,9.86 9.25,9.82 9.22,9.77C8.42,8.74 8.29,7.26 8.84,6.07C7.65,7.06 7,8.72 7.11,10.29C7.13,10.65 7.18,11 7.3,11.36C7.41,11.8 7.59,12.23 7.82,12.61C8.57,13.86 9.9,14.76 11.32,14.94C12.84,15.14 14.46,14.85 15.63,13.79C16.93,12.59 17.4,10.67 16.71,9L16.61,8.83C16.47,8.5 16.28,8.2 16.04,7.93L16.07,7.92M13.83,12.47C13.63,12.65 13.31,12.83 13.05,12.91C12.26,13.19 11.46,12.79 11,12.31C11.84,12.11 12.34,11.47 12.5,10.83C12.61,10.25 12.39,9.78 12.29,9.22C12.21,8.69 12.22,8.23 12.42,7.73C12.55,8 12.69,8.28 12.86,8.5C13.41,9.22 14.27,9.54 14.45,10.5C14.47,10.63 14.5,10.72 14.5,10.83C14.5,11.43 14.26,12.07 13.82,12.47`,Pt=`M22 10V13H19V10H22M2 13H5V10H2V13M17 5C17 3.9 16.1 3 15 3H9C7.9 3 7 3.9 7 5V13H17V5M7 15H6V17H11V18L7 22H9.8L12 19.8L14.2 22H17L13 18V17H18V15H7Z`,Ft=`M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z`,It=`M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z`,Lt=`M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z`,Rt=`M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z`,zt=`M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z`,Bt=`M6.5 20Q4.22 20 2.61 18.43 1 16.85 1 14.58 1 12.63 2.17 11.1 3.35 9.57 5.25 9.15 5.88 6.85 7.75 5.43 9.63 4 12 4 14.93 4 16.96 6.04 19 8.07 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 17.38 21.69 18.69 20.38 20 18.5 20H13Q12.18 20 11.59 19.41 11 18.83 11 18V12.85L9.4 14.4L8 13L12 9L16 13L14.6 14.4L13 12.85V18H18.5Q19.55 18 20.27 17.27 21 16.55 21 15.5 21 14.45 20.27 13.73 19.55 13 18.5 13H17V11Q17 8.93 15.54 7.46 14.08 6 12 6 9.93 6 8.46 7.46 7 8.93 7 11H6.5Q5.05 11 4.03 12.03 3 13.05 3 14.5 3 15.95 4.03 17 5.05 18 6.5 18H9V20M12 13Z`,Vt=`M7,17V1H5V5H1V7H5V17A2,2 0 0,0 7,19H17V23H19V19H23V17M17,15H19V7C19,5.89 18.1,5 17,5H9V7H17V15Z`,Ht=`M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z`,Ut=`M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L6.04,7.5L12,10.85L17.96,7.5L12,4.15M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z`,Wt=`M10.07,14.27C10.57,14.03 11.16,14.25 11.4,14.75L13.7,19.74L15.5,18.89L13.19,13.91C12.95,13.41 13.17,12.81 13.67,12.58L13.95,12.5L16.25,12.05L8,5.12V15.9L9.82,14.43L10.07,14.27M13.64,21.97C13.14,22.21 12.54,22 12.31,21.5L10.13,16.76L7.62,18.78C7.45,18.92 7.24,19 7,19A1,1 0 0,1 6,18V3A1,1 0 0,1 7,2C7.24,2 7.47,2.09 7.64,2.23L7.65,2.22L19.14,11.86C19.57,12.22 19.62,12.85 19.27,13.27C19.12,13.45 18.91,13.57 18.7,13.61L15.54,14.23L17.74,18.96C18,19.46 17.76,20.05 17.26,20.28L13.64,21.97Z`,Gt=`M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z`,Kt=`M3 6H21V4H3C1.9 4 1 4.9 1 6V18C1 19.1 1.9 20 3 20H7V18H3V6M13 12H9V13.78C8.39 14.33 8 15.11 8 16C8 16.89 8.39 17.67 9 18.22V20H13V18.22C13.61 17.67 14 16.88 14 16S13.61 14.33 13 13.78V12M11 17.5C10.17 17.5 9.5 16.83 9.5 16S10.17 14.5 11 14.5 12.5 15.17 12.5 16 11.83 17.5 11 17.5M22 8H16C15.5 8 15 8.5 15 9V19C15 19.5 15.5 20 16 20H22C22.5 20 23 19.5 23 19V9C23 8.5 22.5 8 22 8M21 18H17V10H21V18Z`,qt=`M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z`,Jt=`M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z`,Yt=`M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z`,Xt=`M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C12.69,17.5 13.37,17.43 14,17.29L11.72,15C10.29,14.85 9.15,13.71 9,12.28L5.6,8.87C4.61,9.72 3.78,10.78 3.18,12Z`,Zt=`M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z`,Qt=`M17 4H20C21.1 4 22 4.9 22 6V8H20V6H17V4M4 8V6H7V4H4C2.9 4 2 4.9 2 6V8H4M20 16V18H17V20H20C21.1 20 22 19.1 22 18V16H20M7 18H4V16H2V18C2 19.1 2.9 20 4 20H7V18M16 10V14H8V10H16M18 8H6V16H18V8Z`,$t=`M10,5V10H9V5H5V13H9V12H10V17H9V14H5V19H12V17H13V19H19V17H21V21H3V3H21V15H19V10H13V15H12V9H19V5H10Z`,en=`M18.5,4L19.66,8.35L18.7,8.61C18.25,7.74 17.79,6.87 17.26,6.43C16.73,6 16.11,6 15.5,6H13V16.5C13,17 13,17.5 13.33,17.75C13.67,18 14.33,18 15,18V19H9V18C9.67,18 10.33,18 10.67,17.75C11,17.5 11,17 11,16.5V6H8.5C7.89,6 7.27,6 6.74,6.43C6.21,6.87 5.75,7.74 5.3,8.61L4.34,8.35L5.5,4H18.5Z`,tn=`M21 7C21 5.62 19.88 4.5 18.5 4.5C18.33 4.5 18.16 4.5 18 4.55V4C18 2.62 16.88 1.5 15.5 1.5C15.27 1.5 15.04 1.53 14.83 1.59C14.46 .66 13.56 0 12.5 0C11.27 0 10.25 .89 10.04 2.06C9.87 2 9.69 2 9.5 2C8.12 2 7 3.12 7 4.5V10.39C6.66 10.08 6.24 9.85 5.78 9.73L5 9.5C4.18 9.29 3.31 9.61 2.82 10.35C2.44 10.92 2.42 11.66 2.67 12.3L5.23 18.73C6.5 21.91 9.57 24 13 24C17.42 24 21 20.42 21 16V7M19 16C19 19.31 16.31 22 13 22C10.39 22 8.05 20.41 7.09 18L4.5 11.45L5 11.59C5.5 11.71 5.85 12.05 6 12.5L7 15H9V4.5C9 4.22 9.22 4 9.5 4S10 4.22 10 4.5V12H12V2.5C12 2.22 12.22 2 12.5 2S13 2.22 13 2.5V12H15V4C15 3.72 15.22 3.5 15.5 3.5S16 3.72 16 4V12H18V7C18 6.72 18.22 6.5 18.5 6.5S19 6.72 19 7V16Z`,nn=`M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z`,rn=`M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M13.96,12.29L11.21,15.83L9.25,13.47L6.5,17H17.5L13.96,12.29Z`,an=`M12,18.54L19.37,12.8L21,14.07L12,21.07L3,14.07L4.62,12.81L12,18.54M12,16L3,9L12,2L21,9L12,16M12,4.53L6.26,9L12,13.47L17.74,9L12,4.53Z`,on=`M20,11H23V13H20V11M1,11H4V13H1V11M13,1V4H11V1H13M4.92,3.5L7.05,5.64L5.63,7.05L3.5,4.93L4.92,3.5M16.95,5.63L19.07,3.5L20.5,4.93L18.37,7.05L16.95,5.63M12,6A6,6 0 0,1 18,12C18,14.22 16.79,16.16 15,17.2V19A1,1 0 0,1 14,20H10A1,1 0 0,1 9,19V17.2C7.21,16.16 6,14.22 6,12A6,6 0 0,1 12,6M14,21V22A1,1 0 0,1 13,23H11A1,1 0 0,1 10,22V21H14M11,18H13V15.87C14.73,15.43 16,13.86 16,12A4,4 0 0,0 12,8A4,4 0 0,0 8,12C8,13.86 9.27,15.43 11,15.87V18Z`,sn=`M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z`,cn=`M15 17H18V14H20V17H23V19H20V22H18V19H15V17M9 6.5C10.4 6.5 11.5 7.6 11.5 9S10.4 11.5 9 11.5 6.5 10.4 6.5 9 7.6 6.5 9 6.5M9 2C12.9 2 16 5.1 16 9C16 14.2 9 22 9 22S2 14.2 2 9C2 5.1 5.1 2 9 2M9 4C6.2 4 4 6.2 4 9C4 10 4 12 9 18.7C14 12 14 10 14 9C14 6.2 11.8 4 9 4Z`,ln=`M20.5,3L20.34,3.03L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21L3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19.03 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3M10,5.47L14,6.87V18.53L10,17.13V5.47M5,6.46L8,5.45V17.15L5,18.31V6.46M19,17.54L16,18.55V6.86L19,5.7V17.54Z`,un=`M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z`,dn=`M19,13H5V11H19V13Z`,fn=`M19 3V21H13V17.5H11V21H5V3H19M15 7H17V5H15V7M11 7H13V5H11V7M7 7H9V5H7V7M15 11H17V9H15V11M11 11H13V9H11V11M7 11H9V9H7V11M15 15H17V13H15V15M11 15H13V13H11V15M7 15H9V13H7V15M15 19H17V17H15V19M7 19H9V17H7V19M21 1H3V23H21V1Z`,pn=`M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z`,mn=`M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z`,hn=`M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z`,gn=`M19.07,4.93L17.66,6.34C19.1,7.79 20,9.79 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12C4,7.92 7.05,4.56 11,4.07V6.09C8.16,6.57 6,9.03 6,12A6,6 0 0,0 12,18A6,6 0 0,0 18,12C18,10.34 17.33,8.84 16.24,7.76L14.83,9.17C15.55,9.9 16,10.9 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12C8,10.14 9.28,8.59 11,8.14V10.28C10.4,10.63 10,11.26 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12C14,11.26 13.6,10.62 13,10.28V2H12A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,9.24 20.88,6.74 19.07,4.93Z`,_n=`M18.4,10.6C16.55,9 14.15,8 11.5,8C6.85,8 2.92,11.03 1.54,15.22L3.9,16C4.95,12.81 7.95,10.5 11.5,10.5C13.45,10.5 15.23,11.22 16.62,12.38L13,16H22V7L18.4,10.6Z`,vn=`M20.2,5.9L21,5.1C19.6,3.7 17.8,3 16,3C14.2,3 12.4,3.7 11,5.1L11.8,5.9C13,4.8 14.5,4.2 16,4.2C17.5,4.2 19,4.8 20.2,5.9M19.3,6.7C18.4,5.8 17.2,5.3 16,5.3C14.8,5.3 13.6,5.8 12.7,6.7L13.5,7.5C14.2,6.8 15.1,6.5 16,6.5C16.9,6.5 17.8,6.8 18.5,7.5L19.3,6.7M19,13H17V9H15V13H5A2,2 0 0,0 3,15V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V15A2,2 0 0,0 19,13M8,18H6V16H8V18M11.5,18H9.5V16H11.5V18M15,18H13V16H15V18Z`,yn=`M1.39,18.36L3.16,16.6L4.58,18L5.64,16.95L4.22,15.54L5.64,14.12L8.11,16.6L9.17,15.54L6.7,13.06L8.11,11.65L9.53,13.06L10.59,12L9.17,10.59L10.59,9.17L13.06,11.65L14.12,10.59L11.65,8.11L13.06,6.7L14.47,8.11L15.54,7.05L14.12,5.64L15.54,4.22L18,6.7L19.07,5.64L16.6,3.16L18.36,1.39L22.61,5.64L5.64,22.61L1.39,18.36Z`,bn=`M20 19.88V22L18.2 20.83L13.41 11.83A4.94 4.94 0 0 0 15.19 10.83M15 7A3 3 0 0 1 12 10A3.27 3.27 0 0 1 11.56 10L5.8 20.83L4 22V19.88L9.79 9A3 3 0 0 1 12 4V2A1 1 0 0 1 13 3V4.18A3 3 0 0 1 15 7M13 7A1 1 0 1 0 12 8A1 1 0 0 0 13 7M4.22 10L6 11.8L4.56 14.56L2.1 12.1M12 17.76L10.5 16.25L9 19L12 22L15 19L13.53 16.23M19.78 10L18 11.8L19.5 14.56L21.9 12.1Z`,xn=`M3,21H6V18H3M8,21H11V14H8M13,21H16V9H13M18,21H21V3H18V21Z`,Sn=`M21 9V7C21 5.35 19.65 4 18 4H14C13.23 4 12.53 4.3 12 4.78C11.47 4.3 10.77 4 10 4H6C4.35 4 3 5.35 3 7V9C1.35 9 0 10.35 0 12V17C0 18.65 1.35 20 3 20V22H5V20H19V22H21V20C22.65 20 24 18.65 24 17V12C24 10.35 22.65 9 21 9M14 6H18C18.55 6 19 6.45 19 7V9.78C18.39 10.33 18 11.12 18 12V14H13V7C13 6.45 13.45 6 14 6M5 7C5 6.45 5.45 6 6 6H10C10.55 6 11 6.45 11 7V14H6V12C6 11.12 5.61 10.33 5 9.78V7M22 17C22 17.55 21.55 18 21 18H3C2.45 18 2 17.55 2 17V12C2 11.45 2.45 11 3 11S4 11.45 4 12V16H20V12C20 11.45 20.45 11 21 11S22 11.45 22 12V17Z`,Cn=`M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z`,wn=`M12,18A6,6 0 0,1 6,12C6,11 6.25,10.03 6.7,9.2L5.24,7.74C4.46,8.97 4,10.43 4,12A8,8 0 0,0 12,20V23L16,19L12,15M12,4V1L8,5L12,9V6A6,6 0 0,1 18,12C18,13 17.75,13.97 17.3,14.8L18.76,16.26C19.54,15.03 20,13.57 20,12A8,8 0 0,0 12,4Z`,Tn=`M2 7H22V10H20L21 19H18.5L17.94 14H6.06L5.5 19H3L4 10H2V7M17.5 10H6.5L6.29 12H17.71L17.5 10Z`,En=`M8 13C6.14 13 4.59 14.28 4.14 16H2V18H4.14C4.59 19.72 6.14 21 8 21S11.41 19.72 11.86 18H22V16H11.86C11.41 14.28 9.86 13 8 13M8 19C6.9 19 6 18.1 6 17C6 15.9 6.9 15 8 15S10 15.9 10 17C10 18.1 9.1 19 8 19M19.86 6C19.41 4.28 17.86 3 16 3S12.59 4.28 12.14 6H2V8H12.14C12.59 9.72 14.14 11 16 11S19.41 9.72 19.86 8H22V6H19.86M16 9C14.9 9 14 8.1 14 7C14 5.9 14.9 5 16 5S18 5.9 18 7C18 8.1 17.1 9 16 9Z`,Dn=`M12.5,8C9.85,8 7.45,9 5.6,10.6L2,7V16H11L7.38,12.38C8.77,11.22 10.54,10.5 12.5,10.5C16.04,10.5 19.05,12.81 20.1,16L22.47,15.22C21.08,11.03 17.15,8 12.5,8Z`,On=`M9,16V10H5L12,3L19,10H15V16H9M5,20V18H19V20H5Z`,kn=`M2,2V8H4.28L5.57,16H4V22H10V20.06L15,20.05V22H21V16H19.17L20,9H22V3H16V6.53L14.8,8H9.59L8,5.82V2M4,4H6V6H4M18,5H20V7H18M6.31,8H7.11L9,10.59V14H15V10.91L16.57,9H18L17.16,16H15V18.06H10V16H7.6M11,10H13V12H11M6,18H8V20H6M17,18H19V20H17`,An=`M3,16H12V21H3V16M2,10H8V15H2V10M9,10H15V15H9V10M16,10H22V15H16V10M13,16H21V21H13V16M3,4H11V9H3V4M12,4H21V9H12V4Z`,jn=`M4.06,6.15C3.97,6.17 3.88,6.22 3.8,6.28C2.66,7.9 2,9.87 2,12A10,10 0 0,0 12,22C15,22 17.68,20.68 19.5,18.6L17,18.85C14.25,19.15 11.45,19.19 8.66,18.96C7.95,18.94 7.24,18.76 6.59,18.45C5.73,18.06 5.15,17.23 5.07,16.29C5.06,16.13 5.12,16 5.23,15.87L7.42,13.6L15.03,5.7V5.6H10.84C8.57,5.64 6.31,5.82 4.06,6.15M20.17,17.5C20.26,17.47 20.35,17.44 20.43,17.39C21.42,15.83 22,14 22,12A10,10 0 0,0 12,2C9.22,2 6.7,3.13 4.89,4.97H5.17C8.28,4.57 11.43,4.47 14.56,4.65C15.5,4.64 16.45,4.82 17.33,5.17C18.25,5.53 18.89,6.38 19,7.37C19,7.53 18.93,7.7 18.82,7.82L9.71,17.19L9,17.95V18.06H13.14C15.5,18 17.84,17.81 20.17,17.5Z`,F={chair:{width:.5,depth:.5,icon:Pt},table:{width:1.2,depth:.8,icon:Tn},sofa:{width:2,depth:.9,icon:Sn},bed:{width:1.4,depth:2,icon:Mt},firepit:{width:.8,depth:.8,icon:Nt},generic:{width:1,depth:1,icon:Ut}},Mn=Object.keys(F);function Nn(e){return typeof e==`string`&&Object.prototype.hasOwnProperty.call(F,e)}function Pn(e){let t=e.rotation*Math.PI/180,n=Math.cos(t),r=Math.sin(t),i=e.width/2,a=e.depth/2;return[[-i,-a],[i,-a],[i,a],[-i,a]].map(([t,i])=>({x:e.x+t*n-i*r,y:e.y+t*r+i*n}))}var Fn=.3,In=.05,Ln=.6,Rn=3;function zn(e){return[...e.trim().slice(0,400)].slice(0,200).join(``).trim()}function Bn(e){return Number.isFinite(e)?Math.min(5,Math.max(In,e)):Fn}function Vn(e){return Number.isFinite(e)?(e%360+360)%360:0}function Hn(e){return Ln*e.size*Math.max(1,[...e.text].length)}function Un(e){let t=e.rotation*Math.PI/180,n=Math.cos(t),r=Math.sin(t),i=Hn(e)/2,a=e.size/2;return[[-i,-a],[i,-a],[i,a],[-i,a]].map(([t,i])=>({x:e.x+t*n-i*r,y:e.y+t*r+i*n}))}function Wn(e,t){return e.size*t>=5}function Gn(e,t,n){let r=Rn/n;for(let i=e.length-1;i>=0;i--){let a=e[i];if(!Wn(a,n))continue;let o=a.rotation*Math.PI/180,s=Math.cos(o),c=Math.sin(o),l=t.x-a.x,u=t.y-a.y,d=l*s+u*c,f=-l*c+u*s;if(Math.abs(d)<=Hn(a)/2+r&&Math.abs(f)<=a.size/2+r)return a.id}return null}var Kn={drywall:{id:`drywall`,db:3,wall:!0,color:`#b8bcc6`,pattern:`solid`},wood:{id:`wood`,db:4,wall:!0,color:`#b98a5a`,pattern:`solid`},glass:{id:`glass`,db:3,wall:!0,color:`#7cc4e4`,pattern:`glass`},glass_lowe:{id:`glass_lowe`,db:15,wall:!0,color:`#4f8fb3`,pattern:`glass`},brick:{id:`brick`,db:8,wall:!0,color:`#c0634a`,pattern:`hatch`},block:{id:`block`,db:11,wall:!0,color:`#9a8f84`,pattern:`hatch`},concrete:{id:`concrete`,db:15,wall:!0,color:`#7d838c`,pattern:`dense`},reinforced:{id:`reinforced`,db:22,wall:!0,color:`#555b66`,pattern:`dense`},metal:{id:`metal`,db:30,wall:!0,color:`#3d4450`,pattern:`dense`},slab_wood:{id:`slab_wood`,db:8,wall:!1,color:`#b98a5a`,pattern:`solid`},slab_concrete:{id:`slab_concrete`,db:20,wall:!1,color:`#7d838c`,pattern:`dense`}},qn=Object.values(Kn).filter(e=>e.wall),Jn=Object.values(Kn).filter(e=>!e.wall);function Yn(e,t){return e.materials[t]??Kn[t]?.db??0}function Xn(e){return typeof e==`string`&&e in Kn}var Zn={heatmap:!0,devices:!0,links:!0,labels:!0,measurements:!0,background:!0,suggestions:!0,ghost:!0,roof:!0};function Qn(e){let t=e&&typeof e==`object`?e:{},n={...Zn};for(let e of Object.keys(Zn))typeof t[e]==`boolean`&&(n[e]=t[e]);return n}var $n=[`heatmap`,`devices`,`links`,`labels`,`measurements`,`background`,`suggestions`,`roof`],er=[`heatmap`,`devices`,`links`,`labels`,`background`,`roof`];function tr(e,t){let n=e??er;return t===void 0?n.includes(`devices`)||n.includes(`measurements`)?[...n]:[...n,`devices`]:[...n]}function nr(e,t){let n=new Set(tr(e,t)),r={...Zn};for(let e of Object.keys(r))r[e]=e!==`ghost`&&n.has(e);return r}function rr(e){return`${Number(e.toFixed(2))} m`}var ir=e=>e.length*6.2+6;function ar(e,t,n){if(O(e.a,e.b)<1e-6)return null;let r=e.curve?mt(N(e)):O(e.a,e.b),i=n?`${rr(r)} · ${n}`:rr(r);if(ir(i)>r*t)return null;let a=Math.atan2(e.b.y-e.a.y,e.b.x-e.a.x)*180/Math.PI;a>90?a-=180:a<=-90&&(a+=180);let o=a*Math.PI/180;return{at:e.curve?dt(e.a,e.b,e.curve):k(e.a,e.b,.5),angle:a,normal:{x:Math.sin(o),y:-Math.cos(o)},text:i}}var I=1e-4;function or(e,t,n){let r=null,i=1/0;for(let a=0;a<t.length;a++){let o=n[a];if(O(o[0],e)<=I||O(o[o.length-1],e)<=I)continue;let s=t[a].thickness/2+1e-9;for(let t=0;t<o.length-1;t++){let n=A(e,o[t],o[t+1]),c=O(e,n);c<=s&&c<i&&(i=c,r={pt:{x:n.x,y:n.y},wall:a,seg:t})}}return r}var sr=class{constructor(){this.pts=[],this.grid=/* @__PURE__ */ new Map}id(e){let t=Math.round(e.x/I),n=Math.round(e.y/I);for(let r=-1;r<=1;r++)for(let i=-1;i<=1;i++)for(let a of this.grid.get(`${t+r},${n+i}`)??[])if(O(this.pts[a],e)<=I)return a;let r=this.pts.length;this.pts.push({x:e.x,y:e.y});let i=`${t},${n}`,a=this.grid.get(i);return a?a.push(r):this.grid.set(i,[r]),r}},cr=e=>{let t=0;for(let n=0,r=e.length-1;n<e.length;r=n++)t+=e[r].x*e[n].y-e[n].x*e[r].y;return t/2};function lr(e){let t=e.slice(),n=!0;for(;n&&t.length>3;){n=!1;for(let e=0;e<t.length&&t.length>3;e++){let r=t[(e-1+t.length)%t.length],i=t[e],a=t[(e+1)%t.length],o=i.x-r.x,s=i.y-r.y,c=a.x-i.x,l=a.y-i.y,u=Math.hypot(o,s),d=Math.hypot(c,l);if(u<1e-12||d<1e-12)continue;let f=(o*l-s*c)/(u*d);Math.abs(f)<1e-6&&o*c+s*l>0&&(t.splice(e,1),n=!0,e--)}}return t}function ur(e){let t=e.map(e=>N(e).map(e=>({x:e.x,y:e.y}))),n=e.map((n,r)=>({a:or(t[r][0],e,t),b:or(t[r][t[r].length-1],e,t)})),r=[],i=[];t.forEach((e,t)=>{let a=e.slice();n[t].a&&(a[0]=n[t].a.pt),n[t].b&&(a[a.length-1]=n[t].b.pt),i.push(r.length);for(let e=0;e<a.length-1;e++)r.push({a:a[e],b:a[e+1],wall:t,cuts:[]})}),n.forEach(e=>{for(let t of[e.a,e.b])t&&r[i[t.wall]+t.seg].cuts.push(t.pt)});let a=r.map(e=>Tt([e.a,e.b]));for(let e=0;e<r.length;e++)for(let t=e+1;t<r.length;t++){if(r[e].wall===r[t].wall)continue;let n=a[e],i=a[t];if(n.maxX<i.minX-I||i.maxX<n.minX-I||n.maxY<i.minY-I||i.maxY<n.minY-I)continue;let o=ot(r[e].a,r[e].b,r[t].a,r[t].b);if(!o)continue;let s={x:o.x,y:o.y};r[e].cuts.push(s),r[t].cuts.push(s)}let o=new sr,s=/* @__PURE__ */ new Map,c=(e,t)=>{e!==t&&(s.has(e)||s.set(e,/* @__PURE__ */ new Set),s.has(t)||s.set(t,/* @__PURE__ */ new Set),s.get(e).add(t),s.get(t).add(e))};for(let e of r){let t=e.b.x-e.a.x,n=e.b.y-e.a.y,r=t*t+n*n;if(r<1e-18)continue;let i=[e.a,...e.cuts,e.b].map(i=>({p:i,t:((i.x-e.a.x)*t+(i.y-e.a.y)*n)/r})).sort((e,t)=>e.t-t.t);for(let e=0;e<i.length-1;e++)c(o.id(i[e].p),o.id(i[e+1].p))}let l=[...s.keys()].filter(e=>s.get(e).size<2);for(;l.length;){let e=l.pop(),t=s.get(e);if(t){s.delete(e);for(let n of t){let t=s.get(n);t&&(t.delete(e),t.size<2&&l.push(n))}}}let u=o.pts,d=/* @__PURE__ */ new Map;for(let[e,t]of s)d.set(e,[...t].sort((t,n)=>Math.atan2(u[t].y-u[e].y,u[t].x-u[e].x)-Math.atan2(u[n].y-u[e].y,u[n].x-u[e].x)));let f=u.length,p=/* @__PURE__ */ new Set,m=[];for(let[e,t]of d)for(let n of t){if(p.has(e*f+n))continue;let t=[],r=e,i=n;for(;!p.has(r*f+i);){p.add(r*f+i),t.push(r);let e=d.get(i),n=e[(e.indexOf(r)-1+e.length)%e.length];r=i,i=n}let a=t.map(e=>({x:u[e].x,y:u[e].y}));cr(a)<=0||M(a)<.25||m.push(lr(a))}return m}var dr=/* @__PURE__ */ new WeakMap;function fr(e){let t=dr.get(e);return t||(t=ur(e),dr.set(e,t)),t}function pr(e){let t=Tt(e);if(!t)return{x:0,y:0};let n=null,r=-1;for(let i of[.5,.35,.65,.2,.8]){let a=t.minY+(t.maxY-t.minY)*i,o=[];for(let t=0,n=e.length-1;t<e.length;n=t++){let r=e[n],i=e[t];r.y>a!=i.y>a&&o.push(r.x+(a-r.y)*(i.x-r.x)/(i.y-r.y))}o.sort((e,t)=>e-t);for(let e=0;e+1<o.length;e+=2){let t=o[e+1]-o[e];t>r&&(r=t,n={x:(o[e]+o[e+1])/2,y:a})}}return n??ct(e)}var mr=(e,t)=>{for(let n=0,r=t.length-1;n<t.length;r=n++)if(O(e,A(e,t[r],t[n]))<=I)return!0;return!1},hr=/* @__PURE__ */ new WeakMap,gr=.05;function _r(e,t){if(!t.length)return e;let n=hr.get(e);n||(n=/* @__PURE__ */ new WeakMap,hr.set(e,n));let r=n.get(t);if(r)return r;let i=t.map(e=>{let t=P(e);return{poly:t,inner:pr(t),area:M(t)}});return r=e.filter(e=>{let t=pr(e),n=M(e);return!i.some(r=>Math.abs(r.area-n)<=gr*n&&j(t,r.poly)||j(r.inner,e)&&!mr(r.inner,e)||r.poly.some(t=>j(t,e)&&!mr(t,e)))}),n.set(t,r),r}function vr(e,t){let n=null,r=1/0;for(let i of e){if(!j(t,i))continue;let e=M(i);e<r&&(r=e,n=i)}return n}var yr=e=>Math.round(e*1e9)/1e9;function br(e){let t=e.ridgeAngleDeg*Math.PI/180,n={x:Math.cos(t),y:Math.sin(t)};return{u:n,n:{x:-n.y,y:n.x}}}function xr(e,t){let{u:n,n:r}=br(t),i=1/0,a=-1/0,o=1/0,s=-1/0;for(let t of e){let e=t.x*n.x+t.y*n.y,c=t.x*r.x+t.y*r.y;i=Math.min(i,e),a=Math.max(a,e),o=Math.min(o,c),s=Math.max(s,c)}return{u:n,n:r,umin:i,umax:a,smin:o,smax:s}}function Sr(e,t){let{u:n,n:r,umin:i,umax:a,smin:o,smax:s}=xr(e,t),c=(e,t)=>({x:yr(e*n.x+t*r.x),y:yr(e*n.y+t*r.y)}),l=e=>[c(i,e),c(a,e)],u=(i+a)/2;if(t.shape===`gable`){let e=(o+s)/2;return{ridge:l(e),eaves:[l(o),l(s)],low:c(u,o),high:c(u,e)}}return{ridge:l(s),eaves:[l(o)],low:c(u,o),high:c(u,s)}}var Cr=(e,t,n)=>j(e,t)||t.some((r,i)=>st(e,r,t[(i+1)%t.length])<=n);function wr(e,t,n=1e-6){return e.every(e=>Cr(e,t,n))?e.every((r,i)=>{let a=e[(i+1)%e.length],o=[0,1];return t.forEach((e,i)=>{let s=t[(i+1)%t.length],c=ot(r,a,e,s);c&&o.push(c.t),st(e,r,a)<=n&&o.push(A(e,r,a).t)}),o.sort((e,t)=>e-t),o.every((e,i)=>i===0||e-o[i-1]<=n||Cr(k(r,a,(e+o[i-1])/2),t,n))}):!1}function Tr(e){let t=e.roof?.openings;if(!t?.length)return e;let n=P(e),r=t.filter(e=>wr(e.points,n));if(r.length===t.length)return e;let{openings:i,...a}=e.roof;return{...e,roof:r.length?{...a,openings:r}:a}}var L={pathLossExponent:2.2,refLoss1m:40,rxSensitivity:-100,defaultTx:{Coordinator:5,Router:5,EndDevice:3},materials:{},autoCalibrate:!0};function Er(e,t){return t===`Unknown`?e.defaultTx.EndDevice:e.defaultTx[t]}var Dr=2.7,Or=.15,R=1e-6,kr=.9,Ar=.2,jr=.01,Mr=64,Nr=100,z=`dev:`;function Pr(e,t,n,r){if(n<=0)return!0;let i=t/2/n,a=e-i,o=e+i;return r.some(e=>{let t=e.width/2/n;return a<e.offset+t&&o>e.offset-t})}function Fr(e,t,n){if(t+.1>n)return!1;let r=t/2/n;return e-r>=-1e-9&&e+r<=1+1e-9}function Ir(e,t){let n=e.openings;if(!n)return;let r=O(e.a,e.b),i=O(t.a,t.b);if(Math.abs(r-i)<R)return n;let a=O(e.a,t.a)>R,o=O(e.b,t.b)>R,s=r/i,c=e=>a&&!o?1-(1-e)*s:o&&!a?e*s:.5+(e-.5)*s,l=n.filter(e=>e.width+.1<=i).map(e=>({o:e,t:c(e.offset),half:e.width/2/i})).sort((e,t)=>e.t-t.t),u=0;for(let e of l)e.t=Math.min(Math.max(e.t,u+e.half),1-e.half),u=e.t+e.half;let d=1;for(let e=l.length-1;e>=0;e--)l[e].t=Math.min(l[e].t,d-l[e].half),d=l[e].t-l[e].half;let f=/* @__PURE__ */ new Map;u=0;for(let e of l)e.t-e.half<u-1e-9||!Fr(e.t,e.o.width,i)||(f.set(e.o,e.t),u=e.t+e.half);let p=n.filter(e=>f.has(e)).map(e=>({...e,offset:f.get(e)}));return p.length?p:void 0}function Lr(e,t,n){let{openings:r,curve:i,...a}=e,o=e.curve&&pt(e.curve,e.a,e.b,t,n),s=o?{...a,a:t,b:n,curve:o}:{...a,a:t,b:n},c=Ir(e,s);return c?{...s,openings:c}:s}function B(){let e=/* @__PURE__ */ new Uint8Array(6);return crypto.getRandomValues(e),Array.from(e,e=>e.toString(16).padStart(2,`0`)).join(``)}function Rr(){return{version:1,buildings:[],floors:[],placements:{},settings:Vr(L)}}var zr=[`#7c3aed`,`#0284c7`,`#0d9488`,`#d97706`,`#db2777`,`#4f46e5`,`#65a30d`,`#dc2626`],Br=5;function Vr(e){return{...e,defaultTx:{...e.defaultTx},materials:{...e.materials}}}var Hr=e=>[...e].sort((e,t)=>e.level-t.level);function V(e,t,n){return{...e,floors:e.floors.map(e=>e.id===t?n(e):e)}}function H(e,t){return e.floors.find(e=>e.id===t)}function Ur(e,t){return e.buildings.find(e=>e.id===t)}function U(e,t){return e.floors.filter(e=>e.buildingId===t)}function Wr(e,t){return Tt([...t.walls.flatMap(N),...t.rooms.flatMap(P),...(t.items??[]).flatMap(Pn),...(t.labels??[]).flatMap(Un),...Object.values(e.placements).filter(e=>e.floorId===t.id)])}function Gr(e,t){let n=null;for(let r of U(e,t))n=Et(n,Wr(e,r));return n}function Kr(e){let t=[],n=[];for(let r of e)r.startsWith(`dev:`)?n.push(r.slice(4)):t.push(r);return{geom:t,devices:n}}function qr(e,t,n){return n.filter(n=>e.placements[n]?.floorId===t)}function Jr(e,t,n){let{geom:r,devices:i}=Kr(n),a=new Set(r);return Tt([...t.walls.filter(e=>a.has(e.id)).flatMap(N),...t.rooms.filter(e=>a.has(e.id)).flatMap(P),...(t.items??[]).filter(e=>a.has(e.id)).flatMap(Pn),...(t.labels??[]).filter(e=>a.has(e.id)).flatMap(e=>Un(e)),...qr(e,t.id,i).map(t=>e.placements[t])])}function Yr(e,t,n){let{geom:r,devices:i}=Kr(n);return Jr(e,t,r)!==null||qr(e,t.id,i).length>=2}function Xr(e,t){return e.buildings.filter(e=>e.visible).map(n=>U(e,n.id).find(e=>e.level===t)).filter(e=>!!e)}function Zr(e){let t=new Set(e.buildings.filter(e=>e.visible).map(e=>e.id));return[...new Set(e.floors.filter(e=>t.has(e.buildingId)).map(e=>e.level))].sort((e,t)=>e-t)}function Qr(e,t){let n=0,r=0;for(let t of e.buildings){let i=Gr(e,t.id);n=Math.max(n,t.x+(i?i.maxX:0)+Br),r=Math.min(r,t.y+(i?i.minY:0))}let i={id:B(),name:t,color:zr[e.buildings.length%zr.length],x:e.buildings.length?oa(n):0,y:e.buildings.length?oa(r):0,visible:!0};return{project:{...e,buildings:[...e.buildings,i]},buildingId:i.id}}function $r(e,t,n){return{...e,buildings:e.buildings.map(e=>e.id===t?{...e,...n}:e)}}function ei(e){let{ghostFloorId:t,...n}=e;return n}function ti(e,t){return e.filter(e=>!t.has(e.id)).map(e=>e.ghostFloorId&&t.has(e.ghostFloorId)?ei(e):e)}function ni(e,t){let n=new Set(U(e,t).map(e=>e.id)),r=Object.fromEntries(Object.entries(e.placements).filter(([,e])=>!n.has(e.floorId)));return{...e,buildings:e.buildings.filter(e=>e.id!==t),floors:ti(e.floors,n),placements:r}}function ri(e,t,n){let r=U(e,n),i=r[r.length-1],a={id:B(),buildingId:n,name:t,level:i?i.level+1:0,elevation:i?oa(i.elevation+i.height):0,height:Dr,slab:`slab_concrete`,walls:[],rooms:[]};return{project:{...e,floors:Hr([...e.floors,a])},floorId:a.id}}function ii(e,t,n){let r=V(e,t,e=>{let t={...e,...n};return n.height!==void 0&&n.height<e.height&&(t.walls=t.walls.map(e=>{if(e.height===void 0||e.height<n.height)return e;let{height:t,...r}=e;return r})),t});return{...r,floors:Hr(r.floors)}}function ai(e,t,n){return V(e,t,e=>n===void 0?ei(e):{...e,ghostFloorId:n})}function oi(e,t){let n=Object.fromEntries(Object.entries(e.placements).filter(([,e])=>e.floorId!==t));return{...e,floors:ti(e.floors,/* @__PURE__ */ new Set([t])),placements:n}}function si(e,t){let n=H(e,t);if(!n)return{project:e,floorId:t};let r=U(e,n.buildingId),i=r[r.length-1],a={...n,id:B(),name:`${n.name} (2)`,level:i.level+1,elevation:oa(i.elevation+i.height),walls:n.walls.map(e=>({...e,id:B(),...e.openings?{openings:mi(e.openings)}:{},...e.curve?{curve:{...e.curve}}:{}})),rooms:n.rooms.map(e=>({...e,id:B(),points:e.points.map(e=>({...e})),...e.curves?{curves:e.curves.map(e=>e?{...e}:null)}:{},...e.roof?{roof:{...e.roof,...e.roof.openings?{openings:e.roof.openings.map(e=>({id:B(),points:e.points.map(e=>({...e}))}))}:{}}}:{}})),...n.items?{items:n.items.map(e=>({...e,id:B()}))}:{},...n.labels?{labels:n.labels.map(e=>({...e,id:B()}))}:{}};return{project:{...e,floors:Hr([...e.floors,a])},floorId:a.id}}function ci(e,t,n){return V(e,t,e=>{let t={...e};return n?t.background=n:delete t.background,t})}function li(e){return{x:e.x-(e.crop?.x??0)*e.scale,y:e.y-(e.crop?.y??0)*e.scale}}function ui(e,t,n){return V(e,t,e=>{if(!e.background)return e;let t={...e.background},r=t.scale,i=li(t);return t.x=i.x+(n?.x??0)*r,t.y=i.y+(n?.y??0)*r,n?t.crop={...n}:delete t.crop,{...e,background:t}})}function di(e,t,n){let r=n.filter(e=>O(e.a,e.b)>R).map(e=>({...e,id:B(),...e.openings?{openings:mi(e.openings)}:{}}));return{project:V(e,t,e=>({...e,walls:[...e.walls,...r]})),ids:r.map(e=>e.id)}}function fi(e,t,n,r){let i=new Set(n);return V(e,t,e=>({...e,walls:e.walls.map(e=>{if(!i.has(e.id))return e;let t={...e,...r};return r.a||r.b?Lr({...t,a:e.a,b:e.b},t.a,t.b):t})}))}function pi(e,t,n,r){let i=H(e,t);if(!i)return e;let a=gt(r,i.height),o=new Set(n),s=!1,c=i.walls.map(e=>{if(!o.has(e.id)||e.height===a)return e;if(s=!0,a===void 0){let{height:t,...n}=e;return n}return{...e,height:a}});return s?V(e,t,e=>({...e,walls:c})):e}var mi=e=>e.map(e=>({...e,id:B()}));function hi(e,t,n,r,i={}){let a=H(e,t)?.walls.find(e=>e.id===n);if(!a||a.curve)return{project:e,id:null};let o=i.width??.9,s=O(a.a,a.b);if(!(o>=.2)||o+.1>s)return{project:e,id:null};let c=a.openings??[];if(Pr(r,o,s,c))return{project:e,id:null};let l={id:B(),offset:r,width:o,material:i.material??`wood`,swing:i.swing??`right`};return{project:V(e,t,e=>({...e,walls:e.walls.map(e=>e.id===n?{...e,openings:[...c,l]}:e)})),id:l.id}}function gi(e,t,n,r,i){if(i.offset!==void 0||i.width!==void 0){let a=H(e,t)?.walls.find(e=>e.id===n),o=a?.openings?.find(e=>e.id===r);if(!a||!o)return e;let s=i.offset??o.offset,c=i.width??o.width,l=O(a.a,a.b);if(!(c>=.2)||!Fr(s,c,l)||Pr(s,c,l,(a.openings??[]).filter(e=>e.id!==r)))return e}return V(e,t,e=>({...e,walls:e.walls.map(e=>e.id===n&&e.openings?{...e,openings:e.openings.map(e=>e.id===r?{...e,...i}:e)}:e)}))}function _i(e,t,n,r){let i=(H(e,t)?.walls.find(e=>e.id===n))?.openings?.find(e=>e.id===r);return!i||i.swing===`none`?e:V(e,t,e=>({...e,walls:e.walls.map(e=>e.id!==n||!e.openings?e:{...e,openings:e.openings.map(e=>{if(e.id!==r)return e;if(e.flip){let{flip:t,...n}=e;return n}return{...e,flip:!0}})})}))}function vi(e,t,n,r){return V(e,t,e=>({...e,walls:e.walls.map(e=>{if(e.id!==n)return e;let{openings:t,...i}=e,a=(e.openings??[]).filter(e=>e.id!==r);return a.length?{...i,openings:a}:i})}))}function yi(e,t,n,r){let i={id:B(),name:n,points:r.map(e=>({...e}))};return{project:V(e,t,e=>({...e,rooms:[...e.rooms,i]})),id:i.id}}function bi(e,t,n,r){return V(e,t,e=>({...e,rooms:e.rooms.map(e=>{if(e.id!==n)return e;let t={...e,...r};return`points`in r||`curves`in r?Tr(t):t})}))}function xi(e,t,n,r){let i=H(e,t)?.walls.find(e=>e.id===n);return!i||r&&i.openings?.length?e:V(e,t,e=>({...e,walls:e.walls.map(e=>{if(e.id!==n)return e;if(!r){let{curve:t,...n}=e;return n}return{...e,curve:{...r}}})}))}function Si(e,t,n,r,i){return V(e,t,e=>({...e,rooms:e.rooms.map(e=>{if(e.id!==n||r<0||r>=e.points.length)return e;let t=e.points.map((t,n)=>n===r?i?{...i}:null:e.curves?.[n]??null);if(!t.some(e=>e)){let{curves:t,...n}=e;return Tr(n)}return Tr({...e,curves:t})})}))}var Ci=(e,t)=>e.length===t.length&&e.every((e,n)=>e.x===t[n].x&&e.y===t[n].y);function wi(e,t){if(!e||!t)return e===t;let n=e.openings??[],r=t.openings??[];return e.shape===t.shape&&e.lowHeight===t.lowHeight&&e.highHeight===t.highHeight&&e.ridgeAngleDeg===t.ridgeAngleDeg&&n.length===r.length&&n.every((e,t)=>e.id===r[t].id&&Ci(e.points,r[t].points))}function Ti(e,t,n,r){let i=H(e,t)?.rooms.find(e=>e.id===n);if(!i)return e;let a;if(r){let{openings:e,...t}=r;a={...t,highHeight:Math.max(r.lowHeight,r.highHeight),...e?.length?{openings:e}:{}}}return wi(i.roof,a)?e:V(e,t,e=>({...e,rooms:e.rooms.map(e=>{if(e.id!==n)return e;if(!a){let{roof:t,...n}=e;return n}return{...e,roof:a}})}))}function Ei(e,t,n,r){let i=H(e,t)?.rooms.find(e=>e.id===n);if(!i?.roof)return{project:e,id:null};let a={id:B(),points:r.map(e=>({...e}))};return{project:Ti(e,t,n,{...i.roof,openings:[...i.roof.openings??[],a]}),id:a.id}}function Di(e,t,n,r){let i=H(e,t)?.rooms.find(e=>e.id===n);return i?.roof?Ti(e,t,n,{...i.roof,openings:(i.roof.openings??[]).filter(e=>e.id!==r)}):e}function Oi(e){let t=e=>e.roof!==void 0||e.labelPos!==void 0,n=e=>!!e.openings?.some(e=>e.flip!==void 0),r=e=>e.items!==void 0||e.labels!==void 0||e.background!==void 0||e.ghostFloorId!==void 0||e.rooms.some(t)||e.walls.some(n);return e.floors.some(r)?{...e,floors:e.floors.map(e=>{if(!r(e))return e;let{items:i,labels:a,background:o,ghostFloorId:s,...c}=e;return{...c,walls:e.walls.map(e=>n(e)?{...e,openings:e.openings.map(({flip:e,...t})=>t)}:e),rooms:e.rooms.map(e=>{if(!t(e))return e;let{roof:n,labelPos:r,...i}=e;return i})}})}:e}function ki(e,t,n,r,i){let a=F[n],o={id:B(),type:n,name:i,x:r.x,y:r.y,width:a.width,depth:a.depth,rotation:0};return{project:V(e,t,e=>({...e,items:[...e.items??[],o]})),id:o.id}}function Ai(e,t,n,r){return V(e,t,e=>({...e,...e.items?{items:e.items.map(e=>e.id===n?{...e,...r}:e)}:{}}))}function ji(e,t,n){let r=zn(n.text);if(!r||!H(e,t)||!Number.isFinite(n.x)||!Number.isFinite(n.y))return e;let i={id:n.id??B(),text:r,x:n.x,y:n.y,size:Bn(n.size),rotation:Vn(n.rotation)};return V(e,t,e=>({...e,labels:[...e.labels??[],i]}))}function Mi(e,t,n,r){let i=H(e,t)?.labels?.find(e=>e.id===n);if(!i)return e;if(r.text!==void 0&&!zn(r.text))return Pi(e,t,[n]);let a=e=>e!==void 0&&Number.isFinite(e),o={...i,...r.text===void 0?{}:{text:zn(r.text)},...a(r.x)?{x:r.x}:{},...a(r.y)?{y:r.y}:{},...a(r.size)?{size:Bn(r.size)}:{},...a(r.rotation)?{rotation:Vn(r.rotation)}:{}};return o.text===i.text&&o.x===i.x&&o.y===i.y&&o.size===i.size&&o.rotation===i.rotation?e:V(e,t,e=>({...e,labels:(e.labels??[]).map(e=>e.id===n?o:e)}))}function Ni(e,t,n,r){return V(e,t,e=>({...e,rooms:e.rooms.map(e=>{if(e.id!==n)return e;if(r===void 0){let{labelPos:t,...n}=e;return n}return{...e,labelPos:{...r}}})}))}function Pi(e,t,n){let r=new Set(n);return V(e,t,e=>{let{items:t,labels:n,...i}=e,a=(e.items??[]).filter(e=>!r.has(e.id)),o=(e.labels??[]).filter(e=>!r.has(e.id));return{...i,walls:e.walls.filter(e=>!r.has(e.id)),rooms:e.rooms.filter(e=>!r.has(e.id)),...a.length?{items:a}:{},...o.length?{labels:o}:{}}})}function Fi(e,t,n,r){let i=new Set(n);return V(e,t,e=>{let t=e.walls.filter(e=>i.has(e.id)).flatMap(e=>[e.a,e.b]),n=e=>t.some(t=>O(t,e)<R);return{...e,walls:e.walls.map(e=>{if(i.has(e.id))return{...e,a:E(e.a,r),b:E(e.b,r),...e.curve?{curve:E(e.curve,r)}:{}};let t=n(e.a),a=n(e.b);return!t&&!a?e:Lr(e,t?E(e.a,r):e.a,a?E(e.b,r):e.b)}),rooms:e.rooms.map(e=>i.has(e.id)?{...e,points:e.points.map(e=>E(e,r)),...e.labelPos?{labelPos:E(e.labelPos,r)}:{},...e.curves?{curves:e.curves.map(e=>e?E(e,r):null)}:{},...e.roof?.openings?{roof:{...e.roof,openings:e.roof.openings.map(e=>({...e,points:e.points.map(e=>E(e,r))}))}}:{}}:e),...e.items?{items:e.items.map(e=>i.has(e.id)?{...e,x:e.x+r.x,y:e.y+r.y}:e)}:{},...e.labels?{labels:e.labels.map(e=>i.has(e.id)?{...e,x:e.x+r.x,y:e.y+r.y}:e)}:{}}})}function Ii(e,t,n,r){let{geom:i,devices:a}=Kr(n),o=i.length?Fi(e,t,i,r):e;for(let e of qr(o,t,a)){let t=o.placements[e];o=Gi(o,e,{x:t.x+r.x,y:t.y+r.y})}return o}function Li(e){switch(K(e)){case 0:return{cos:1,sin:0};case 90:return{cos:0,sin:1};case 180:return{cos:-1,sin:0};case 270:return{cos:0,sin:-1};default:{let t=e*Math.PI/180;return{cos:Math.cos(t),sin:Math.sin(t)}}}}function Ri(e,t,n){return{...e,points:e.points.map(e=>t(e)),...e.labelPos?{labelPos:t(e.labelPos)}:{},...e.curves?{curves:e.curves.map(e=>e?t(e):null)}:{},...e.roof?{roof:{...e.roof,ridgeAngleDeg:K(e.roof.ridgeAngleDeg+n),...e.roof.openings?{openings:e.roof.openings.map(e=>({...e,points:e.points.map(e=>t(e))}))}:{}}}:{}}}function zi(e,t,n,r,i){if(!n.length||K(i)===0)return e;let{cos:a,sin:o}=Li(i),s=e=>{let t=e.x-r.x,n=e.y-r.y;return{x:r.x+t*a-n*o,y:r.y+t*o+n*a}},{geom:c,devices:l}=Kr(n),u=new Set(c),d=V(e,t,e=>{let t=e.walls.filter(e=>u.has(e.id)).flatMap(e=>[e.a,e.b]),n=e=>t.some(t=>O(t,e)<R);return{...e,walls:e.walls.map(e=>{if(u.has(e.id))return{...e,a:s(e.a),b:s(e.b),...e.curve?{curve:s(e.curve)}:{}};let t=n(e.a),r=n(e.b);return t||r?Lr(e,t?s(e.a):e.a,r?s(e.b):e.b):e}).filter(e=>O(e.a,e.b)>R),rooms:e.rooms.map(e=>u.has(e.id)?Ri(e,s,i):e),...e.items?{items:e.items.map(e=>u.has(e.id)?{...e,...s(e),rotation:K(e.rotation+i)}:e)}:{},...e.labels?{labels:e.labels.map(e=>u.has(e.id)?{...e,...s(e),rotation:K(e.rotation+i)}:e)}:{}}});for(let e of qr(d,t,l))d=Gi(d,e,s(d.placements[e]));return d}function Bi(e,t,n,r){let i=H(e,t);return!i||!Yr(e,i,n)?e:zi(e,t,n,Dt(Jr(e,i,n)),r)}function Vi(e,t,n){let r=e.points.map((e,r)=>r===t?{...n}:e);if(!e.curves)return Tr({...e,points:r});let i=e.points.length,a=(t-1+i)%i,o=(t+1)%i,s=e.curves.map((r,i)=>r&&(i===a?pt(r,e.points[a],e.points[t],e.points[a],n)??null:i===t?pt(r,e.points[t],e.points[o],n,e.points[o])??null:r)),{curves:c,...l}=e;return Tr(s.some(e=>e)?{...l,points:r,curves:s}:{...l,points:r})}function Hi(e,t,n,r){return V(e,t,e=>{if(n.kind===`room`)return{...e,rooms:e.rooms.map(e=>e.id===n.id?Vi(e,n.index,r):e)};let t=e.walls.find(e=>e.id===n.id);if(!t)return e;let i=t[n.end];return{...e,walls:e.walls.map(e=>{let t=O(e.a,i)<R,n=O(e.b,i)<R;return t||n?Lr(e,t?{...r}:e.a,n?{...r}:e.b):e}).filter(e=>O(e.a,e.b)>R)}})}function Ui(e,t,n,r){let i=H(e,t)?.walls.find(e=>e.id===n);if(!i||i.curve||!Number.isFinite(r)||r<.01)return e;let a=O(i.a,i.b);if(a<=R||Math.abs(a-r)<R)return e;let o=r/a,s=e=>Math.round(e*1e9)/1e9+0,c={x:s(i.a.x+(i.b.x-i.a.x)*o),y:s(i.a.y+(i.b.y-i.a.y)*o)};return Hi(e,t,{kind:`wall`,id:n,end:`b`},c)}function Wi(e,t,n){return{...e,placements:{...e.placements,[t]:n}}}function Gi(e,t,n){let r=e.placements[t];return r?Wi(e,t,{...r,...n}):e}function Ki(e,t){let n={...e.placements};return delete n[t],{...e,placements:n}}function qi(e,t){return{...e,settings:{...e.settings,...t}}}var W=(e,t)=>typeof e==`number`&&Number.isFinite(e)?e:t,G=e=>!!e&&typeof e==`object`&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&typeof e.x==`number`&&typeof e.y==`number`,K=e=>(e%360+360)%360,q=(e,t)=>typeof e==`string`&&e?e:t,J=e=>e&&typeof e==`object`&&!Array.isArray(e)?e:{};function Ji(e){let t=J(e),n=W(t.offset,NaN),r=W(t.width,NaN);if(!Number.isFinite(n)||n<0||n>1||!Number.isFinite(r)||r<.2)return null;let i=t.swing===`left`||t.swing===`right`||t.swing===`none`?t.swing:`right`,a={id:q(t.id,B()),offset:n,width:r,material:Xn(t.material)?t.material:`wood`,swing:i};return t.flip===!0&&(a.flip=!0),a}function Yi(e,t){let n=J(e);if(!G(n.a)||!G(n.b)||O(n.a,n.b)<=R)return null;let r={id:q(n.id,B()),a:{x:n.a.x,y:n.a.y},b:{x:n.b.x,y:n.b.y},thickness:Math.max(.02,W(n.thickness,Or)),material:Xn(n.material)?n.material:`drywall`};G(n.curve)&&(r.curve={x:n.curve.x,y:n.curve.y});let i=gt(n.height,t);i!==void 0&&(r.height=i);let a=O(r.a,r.b),o=[];if(Array.isArray(n.openings))for(let e of n.openings){if(o.length>=Mr)break;let t=Ji(e);t&&Fr(t.offset,t.width,a)&&(Pr(t.offset,t.width,a,o)||o.push(t))}return o.length&&(r.openings=o),r.openings&&r.curve&&delete r.curve,r}function Xi(e){let t=J(e);if(t.shape!==`flat`&&t.shape!==`shed`&&t.shape!==`gable`)return;let n=Math.max(.5,W(t.lowHeight,Dr)),r={shape:t.shape,lowHeight:n,highHeight:Math.max(n,W(t.highHeight,n)),ridgeAngleDeg:K(W(t.ridgeAngleDeg,0))};if(Array.isArray(t.openings)){let e=t.openings.map(e=>{let t=J(e),n=Array.isArray(t.points)?t.points:[];return n.length<3||!n.every(G)?null:{id:q(t.id,B()),points:n.map(e=>({x:e.x,y:e.y}))}}).filter(e=>!!e);e.length&&(r.openings=e)}return r}function Zi(e){let t=J(e),n=Array.isArray(t.points)?t.points.filter(G).map(e=>({x:e.x,y:e.y})):[];if(n.length<3)return null;let r={id:q(t.id,B()),name:q(t.name,``),points:n};if(G(t.labelPos)&&(r.labelPos={x:t.labelPos.x,y:t.labelPos.y}),Array.isArray(t.curves)&&t.curves.length===n.length){let e=t.curves.map(e=>G(e)?{x:e.x,y:e.y}:null);e.some(e=>e)&&(r.curves=e)}let i=Xi(t.roof);return i&&(r.roof=i),r}function Qi(e,t,n){let r=J(e),i=W(r.x,NaN),a=W(r.y,NaN),o=W(r.w,NaN),s=W(r.h,NaN);if([i,a,o,s].every(Number.isFinite)&&!(o<=0||s<=0)&&!(i<0||a<0||i+o>t+1e-6||a+s>n+1e-6))return{x:i,y:a,w:o,h:s}}function $i(e){let t=J(e);if(typeof t.imageId!=`string`||!/^[0-9a-f]{32}$/.test(t.imageId)||!(W(t.width,0)>0)||!(W(t.height,0)>0))return;let n=W(t.width,0),r=W(t.height,0),i={imageId:t.imageId,width:n,height:r,x:W(t.x,0),y:W(t.y,0),scale:W(t.scale,.01)>0?W(t.scale,.01):.01,rotation:W(t.rotation,0),opacity:Math.min(1,Math.max(0,W(t.opacity,.5))),visible:t.visible!==!1},a=Qi(t.crop,n,r);return a&&(i.crop=a),i}function ea(e){let t=J(e);if(!Nn(t.type))return null;let n=W(t.x,NaN),r=W(t.y,NaN);if(!Number.isFinite(n)||!Number.isFinite(r))return null;let i=F[t.type];return{id:q(t.id,B()),type:t.type,name:typeof t.name==`string`?t.name:``,x:n,y:r,width:Math.min(Nr,Math.max(.1,W(t.width,i.width))),depth:Math.min(Nr,Math.max(.1,W(t.depth,i.depth))),rotation:K(W(t.rotation,0))}}function ta(e){let t=J(e),n=typeof t.text==`string`?zn(t.text):``,r=W(t.x,NaN),i=W(t.y,NaN);return!n||!Number.isFinite(r)||!Number.isFinite(i)?null:{id:q(t.id,B()),text:n,x:r,y:i,size:Bn(W(t.size,Fn)),rotation:Vn(W(t.rotation,0))}}function na(e,t){let n=J(e);if(typeof n.id!=`string`||!n.id)return null;let r=W(n.level,t),i=Math.max(1,W(n.height,Dr)),a={id:n.id,buildingId:q(n.buildingId,``),name:q(n.name,`Floor ${t+1}`),level:r,elevation:W(n.elevation,r*Dr),height:i,slab:Xn(n.slab)?n.slab:`slab_concrete`,walls:Array.isArray(n.walls)?n.walls.map(e=>Yi(e,i)).filter(e=>!!e):[],rooms:Array.isArray(n.rooms)?n.rooms.map(Zi).filter(e=>!!e):[]},o=$i(n.background);o&&(a.background=o),typeof n.ghostFloorId==`string`&&n.ghostFloorId&&(a.ghostFloorId=n.ghostFloorId);let s=Array.isArray(n.items)?n.items.map(ea).filter(e=>!!e):[];s.length&&(a.items=s);let c=[];if(Array.isArray(n.labels))for(let e of n.labels){if(c.length>=500)break;let t=ta(e);t&&c.push(t)}return c.length&&(a.labels=c),a}var ra=`main`;function ia(e,t){let n=J(e);return typeof n.id!=`string`||!n.id?null:{id:n.id,name:q(n.name,`Building ${t+1}`),color:typeof n.color==`string`&&/^#[0-9a-f]{6}$/i.test(n.color)?n.color:zr[t%zr.length],x:W(n.x,0),y:W(n.y,0),visible:n.visible!==!1}}function aa(e,t={}){let n=J(e),r=(Array.isArray(n.buildings)?n.buildings:[]).map(ia).filter(e=>!!e).filter((e,t,n)=>n.findIndex(t=>t.id===e.id)===t),i=Hr((Array.isArray(n.floors)?n.floors:[]).map(na).filter(e=>!!e)),a=new Set(i.map(e=>e.id));for(let e of i)e.ghostFloorId&&(e.ghostFloorId===e.id||!a.has(e.ghostFloorId))&&delete e.ghostFloorId;let o=new Set(r.map(e=>e.id)),s=i.filter(e=>!o.has(e.buildingId));if(s.length){let e=r[0];e||(e={id:ra,name:t.defaultBuildingName??`Building 1`,color:zr[0],x:0,y:0,visible:!0},r.push(e));for(let t of s)t.buildingId=e.id}let c=new Set(i.map(e=>e.id)),l={};for(let[e,t]of Object.entries(J(n.placements))){let n=J(t);if(typeof n.floorId!=`string`||!c.has(n.floorId)||!Number.isFinite(n.x)||!Number.isFinite(n.y))continue;let r={floorId:n.floorId,x:n.x,y:n.y,height:W(n.height,1)};typeof n.txPower==`number`&&Number.isFinite(n.txPower)&&(r.txPower=n.txPower),l[e]=r}let u=J(n.settings);return{version:1,buildings:r,floors:i,placements:l,settings:{pathLossExponent:W(u.pathLossExponent,L.pathLossExponent),refLoss1m:W(u.refLoss1m,L.refLoss1m),rxSensitivity:W(u.rxSensitivity,L.rxSensitivity),defaultTx:{Coordinator:W(J(u.defaultTx).Coordinator,L.defaultTx.Coordinator),Router:W(J(u.defaultTx).Router,L.defaultTx.Router),EndDevice:W(J(u.defaultTx).EndDevice,L.defaultTx.EndDevice)},materials:Object.fromEntries(Object.entries(J(u.materials)).filter(([e,t])=>Xn(e)&&typeof t==`number`&&Number.isFinite(t))),autoCalibrate:u.autoCalibrate!==!1}}}var oa=e=>Math.round(e*1e3)/1e3,sa=[{id:`excellent`,min:-65,color:`#16a34a`},{id:`good`,min:-75,color:`#65a30d`},{id:`fair`,min:-85,color:`#ca8a04`},{id:`weak`,min:-95,color:`#ea580c`},{id:`none`,min:-1/0,color:`#dc2626`}];function ca(e){return(sa.find(t=>e>=t.min)??sa[sa.length-1]).id}var la=(e,t)=>e<t?`${e}|${t}`:`${t}|${e}`,ua=(e,t)=>e.routes.has(la(t.a,t.b)),da=.4,fa=.4;function pa(e){let t=1+4*(1-(e.lqi===null?da:Math.min(1,Math.max(0,e.lqi/255))))**2-(e.relationship===`tree`?fa:0);return Math.max(.2,t)}var ma=/* @__PURE__ */ new WeakMap;function ha(e){if(!e)return ga();let t=ma.get(e);return t||ma.set(e,t=_a(e)),t}function ga(){return{uplink:/* @__PURE__ */ new Map,hops:/* @__PURE__ */ new Map,children:/* @__PURE__ */ new Map,routes:/* @__PURE__ */ new Set}}function _a(e){let t=ga(),n=new Map(e.devices.map(e=>[e.ieee,e.type])),r=e=>n.get(e)===`Coordinator`||n.get(e)===`Router`,i=e.devices.find(e=>e.type===`Coordinator`)?.ieee,a=/* @__PURE__ */ new Map;for(let t of e.links)if(n.has(t.a)&&n.has(t.b))for(let[e,n]of[[t.a,t.b],[t.b,t.a]]){let r=a.get(e)??[];r.push({other:n,link:t}),a.set(e,r)}for(let n of e.devices)t.uplink.set(n.ieee,null),t.hops.set(n.ieee,null);if(!i)return t;let o=/* @__PURE__ */ new Map([[i,0]]),s=/* @__PURE__ */ new Map,c=/* @__PURE__ */ new Set;for(t.hops.set(i,0);;){let e=null;for(let[t,n]of o)!c.has(t)&&(e===null||n<o.get(e))&&(e=t);if(e===null)break;c.add(e);for(let{other:t,link:n}of a.get(e)??[]){if(!r(t)||c.has(t))continue;let i=o.get(e)+pa(n);i<(o.get(t)??1/0)&&(o.set(t,i),s.set(t,{parent:e,link:n}))}}for(let[e,{parent:n,link:r}]of s)t.uplink.set(e,n),t.routes.add(la(r.a,r.b));let l=e=>{if(e===i)return 0;let t=/* @__PURE__ */ new Set,n=0;for(let r=e;r&&r!==i;r=s.get(r)?.parent)if(t.has(r)||(t.add(r),n++,!s.has(r)))return null;return n};for(let e of s.keys())t.hops.set(e,l(e));for(let n of e.devices){if(r(n.ieee))continue;let e=(a.get(n.ieee)??[]).filter(({other:e})=>r(e)&&t.hops.get(e)!==null);if(!e.length)continue;let i=e.find(({other:e,link:t})=>t.relationship===`tree`&&t.parent===e)??e.reduce((e,t)=>(o.get(e.other)??1/0)+pa(e.link)<=(o.get(t.other)??1/0)+pa(t.link)?e:t);t.uplink.set(n.ieee,i.other),t.hops.set(n.ieee,(t.hops.get(i.other)??0)+1),t.routes.add(la(n.ieee,i.other))}for(let[e,n]of t.uplink){if(!n)continue;let r=t.children.get(n)??[];r.push(e),t.children.set(n,r)}return t}var Y=(e,t=20)=>b`<svg class="icon" viewBox="0 0 24 24" width=${t} height=${t} aria-hidden="true"><path d=${e} fill="currentColor"></path></svg>`,va={Coordinator:`#7c3aed`,Router:`#0284c7`,EndDevice:`#0d9488`,Unknown:`#64748b`},ya={Coordinator:jn,Router:vn,EndDevice:Ot,Unknown:nn},ba={ok:`#16a34a`,warn:`#d97706`,bad:`#ea580c`,offline:`#dc2626`,unknown:`#94a3b8`};function xa(e,t){if(!e)return`unknown`;if(e.available===!1)return`offline`;if(e.type===`Coordinator`)return`ok`;if(e.lqi!==null)return e.lqi>=100?`ok`:e.lqi>=60?`warn`:`bad`;if(t!==void 0){let e=ca(t);return e===`excellent`||e===`good`?`ok`:e===`fair`?`warn`:`bad`}return e.available===!0?`ok`:`unknown`}function Sa(e){return e===null?`#94a3b8`:e>=150?`#16a34a`:e>=100?`#65a30d`:e>=60?`#d97706`:`#dc2626`}function Ca(e){return e===null?1.5:1.5+Math.min(1,e/255)*2.5}var wa=e=>e!==void 0&&e<-85;function Ta(e,t,n){return t===`all`?e:e.filter(e=>ua(n,e))}var Ea=1e-6,Da=3,Oa=Math.sin(Math.PI/180),ka=e=>({x:-e.y,y:e.x}),Aa=e=>({x:e.y,y:-e.x}),X=(e,t,n)=>({x:e.x+t.x*n,y:e.y+t.y*n}),ja=(e,t)=>e.x*t.x+e.y*t.y,Ma=(e,t)=>e.x*t.y-e.y*t.x,Na=(e,t)=>{let n=O(e,t);return{x:(t.x-e.x)/n,y:(t.y-e.y)/n}};function Pa(e){let t=[];for(let n of N(e))(!t.length||O(t[t.length-1],n)>Ea)&&t.push(n);return t}function Fa(e,t,n){let r=Na(t,n),i=Math.atan2(r.y,r.x);return i<0&&(i+=2*Math.PI),{wall:e,p:t,u:r,h:e.thickness/2,angle:i}}var Ia=e=>[X(e.p,Aa(e.u),e.h),X(e.p,ka(e.u),e.h)];function La(e,t,n){let r=null;for(let i of t){if(i===e.wall)continue;let t=n.get(i.id);if(!t)continue;let a=i.thickness/2;for(let n=1;n<t.length;n++){let o=A(e.p,t[n-1],t[n]),s=O(e.p,o);if(s>a+Ea||O(o,i.a)<=Ea||O(o,i.b)<=Ea)continue;let c=ka(Na(t[n-1],t[n])),l=ja(e.u,c);Math.abs(l)<Oa||(!r||s<r.d)&&(r={d:s,s0:t[n-1],n:c,face:Math.sign(l)*a})}}if(!r)return null;let{s0:i,n:a,face:o}=r,s=t=>{let n=X(e.p,t,e.h),r=(o-ja({x:n.x-i.x,y:n.y-i.y},a))/ja(e.u,a);return X(n,e.u,r)};return[s(Aa(e.u)),s(ka(e.u))]}function Ra(e,t){let n=[...e].sort((e,t)=>e.angle-t.angle),r=n.length,i=n[0].p,a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Map;for(let e=0;e<r;e++){let t=n[e],s=n[(e+1)%r],c=s.angle-t.angle+(e===r-1?2*Math.PI:0),l=X(i,ka(t.u),t.h),u=X(i,Aa(s.u),s.h),d=Ma(t.u,s.u);if(Math.abs(d)<Oa){o.set(t,[l]),a.set(s,[u]);continue}let f=Ma({x:u.x-l.x,y:u.y-l.y},s.u)/d,p=X(l,t.u,f);O(p,i)<=Da*Math.max(t.h,s.h)?(o.set(t,[p]),a.set(s,[p])):(o.set(t,c>Math.PI?[u,l]:[l]),a.set(s,[u]))}for(let e of n)t.set(e,[...a.get(e),...r>=3?[i]:[],...o.get(e)])}function za(e,t){let n=[],r=[];for(let i=1;i<e.length-1;i++){let a=ka(Na(e[i-1],e[i])),o=ka(Na(e[i],e[i+1])),s=1+ja(a,o),c={x:(a.x+o.x)/s,y:(a.y+o.y)/s};n.push(X(e[i],c,t)),r.push(X(e[i],c,-t))}return{left:n,right:r}}function Ba(e,t){let n=[];for(let r=0;r<e.length;r++){let i=e[r],a=e[(r+e.length-1)%e.length],o=t(i),s=t(a);o>=0?(s<0&&o>0&&n.push(k(a,i,s/(s-o))),n.push(i)):s>0&&n.push(k(a,i,s/(s-o)))}return n}function Va(e,t){let n=Na(e.a,e.b),r=t=>(t.x-e.a.x)*n.x+(t.y-e.a.y)*n.y,i=[];for(let n of lt(e)){let a=t;if(O(n.a,e.a)>Ea){let e=r(n.a);a=Ba(a,t=>r(t)-e)}if(O(n.b,e.b)>Ea){let e=r(n.b);a=Ba(a,t=>e-r(t))}a.length>=3&&i.push(a)}return i}function Ha(e){let t=/* @__PURE__ */ new Map,n=[],r=/* @__PURE__ */ new Map;for(let i of e){let e=Pa(i);if(e.length<2)continue;t.set(i.id,e);let a=Fa(i,e[0],e[1]),o=Fa(i,e[e.length-1],e[e.length-2]);r.set(i.id,[a,o]);for(let e of[a,o]){let t=n.find(t=>O(t[0].p,e.p)<=Ea);t?t.push(e):n.push([e])}}let i=/* @__PURE__ */ new Map;for(let r of n)r.length===1?i.set(r[0],La(r[0],e,t)??Ia(r[0])):Ra(r,i);let a=/* @__PURE__ */ new Map;for(let n of e){let e=t.get(n.id);if(!e)continue;let[o,s]=r.get(n.id),{left:c,right:l}=za(e,n.thickness/2),u=[...i.get(o),...c,...i.get(s),...l.reverse()];a.set(n.id,!n.curve&&n.openings?.length?Va(n,u):[u])}return a}var Ua=/* @__PURE__ */ new WeakMap;function Wa(e){let t=Ua.get(e);return t||Ua.set(e,t=Ha(e)),t}function Ga(e){return e.map(e=>`${e.map((e,t)=>`${t?`L`:`M`}${e.x} ${e.y}`).join(` `)} Z`).join(` `)}function Ka(e){return e.curve?`M${e.a.x} ${e.a.y} Q${e.curve.x} ${e.curve.y} ${e.b.x} ${e.b.y}`:`M${e.a.x} ${e.a.y} L${e.b.x} ${e.b.y}`}function qa(e){return`wall-body`}var Ja=o`
  :host {
    --zfp-bg: var(--primary-background-color, #f4f5f7);
    --zfp-surface: var(--card-background-color, var(--ha-card-background, #ffffff));
    --zfp-surface-2: color-mix(in srgb, var(--zfp-text) 4%, var(--zfp-surface));
    --zfp-surface-3: color-mix(in srgb, var(--zfp-text) 8%, var(--zfp-surface));
    --zfp-text: var(--primary-text-color, #1c1f24);
    --zfp-text-2: var(--secondary-text-color, #5d6470);
    --zfp-text-3: color-mix(in srgb, var(--zfp-text-2) 70%, transparent);
    --zfp-accent: var(--primary-color, #039be5);
    --zfp-accent-soft: color-mix(in srgb, var(--zfp-accent) 14%, transparent);
    --zfp-on-accent: var(--text-primary-color, #ffffff);
    --zfp-divider: var(--divider-color, rgba(0, 0, 0, 0.12));
    --zfp-success: var(--success-color, #16a34a);
    --zfp-warning: var(--warning-color, #d97706);
    --zfp-error: var(--error-color, #dc2626);
    --zfp-radius: var(--ha-card-border-radius, 12px);
    --zfp-radius-sm: 8px;
    --zfp-shadow: 0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 16px rgba(0, 0, 0, 0.08);
    --zfp-shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.18);
    --zfp-ease: cubic-bezier(0.2, 0, 0, 1);
    --zfp-font: var(--paper-font-body1_-_font-family, var(--ha-font-family-body, Roboto, system-ui, sans-serif));
    font-family: var(--zfp-font);
    color: var(--zfp-text);
    -webkit-font-smoothing: antialiased;
  }
`,Ya=o`
  .icon {
    display: block;
    flex: none;
  }
  button {
    font: inherit;
    color: inherit;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border-radius: 18px;
    border: 1px solid var(--zfp-divider);
    background: var(--zfp-surface);
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    transition: background 0.15s var(--zfp-ease), border-color 0.15s, box-shadow 0.15s, transform 0.1s;
  }
  .btn:hover {
    background: var(--zfp-surface-2);
  }
  .btn:active {
    transform: scale(0.98);
  }
  .btn.primary {
    background: var(--zfp-accent);
    border-color: transparent;
    color: var(--zfp-on-accent);
  }
  .btn.primary:hover {
    background: color-mix(in srgb, var(--zfp-accent) 88%, black);
  }
  .btn.danger {
    color: var(--zfp-error);
  }
  .btn[disabled],
  .icon-btn[disabled] {
    opacity: 0.45;
    pointer-events: none;
  }
  .btn.small {
    height: 30px;
    padding: 0 10px;
    font-size: 13px;
  }
  .icon-btn {
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: none;
    background: transparent;
    cursor: pointer;
    color: var(--zfp-text-2);
    transition: background 0.15s var(--zfp-ease), color 0.15s;
  }
  .icon-btn:hover {
    background: var(--zfp-surface-3);
    color: var(--zfp-text);
  }
  .icon-btn.active {
    background: var(--zfp-accent-soft);
    color: var(--zfp-accent);
  }
  button:focus-visible,
  input:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--zfp-accent);
    outline-offset: 2px;
  }
  .field {
    display: grid;
    gap: 4px;
    font-size: 12px;
    color: var(--zfp-text-2);
  }
  .field > span {
    font-weight: 500;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
  }
  .field {
    min-width: 0;
  }
  select {
    text-overflow: ellipsis;
  }
  input[type="text"],
  input[type="number"],
  input[type="search"],
  select {
    height: 36px;
    box-sizing: border-box;
    width: 100%;
    padding: 0 10px;
    border-radius: var(--zfp-radius-sm);
    border: 1px solid var(--zfp-divider);
    background: var(--zfp-surface);
    color: var(--zfp-text);
    font: inherit;
    font-size: 14px;
    transition: border-color 0.15s;
  }
  input:hover,
  select:hover {
    border-color: color-mix(in srgb, var(--zfp-text) 30%, transparent);
  }
  input[type="range"] {
    width: 100%;
    accent-color: var(--zfp-accent);
  }
  input[type="checkbox"] {
    accent-color: var(--zfp-accent);
    width: 16px;
    height: 16px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 500;
    background: var(--zfp-surface-3);
    color: var(--zfp-text-2);
    white-space: nowrap;
  }
  .chip.ok {
    background: color-mix(in srgb, var(--zfp-success) 15%, transparent);
    color: var(--zfp-success);
  }
  .chip.warn {
    background: color-mix(in srgb, var(--zfp-warning) 16%, transparent);
    color: var(--zfp-warning);
  }
  .chip.bad {
    background: color-mix(in srgb, var(--zfp-error) 14%, transparent);
    color: var(--zfp-error);
  }
  .muted {
    color: var(--zfp-text-2);
  }
  .section-title {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--zfp-text-3);
    margin: 0 0 8px;
  }
  .segmented {
    display: inline-flex;
    padding: 3px;
    border-radius: 20px;
    background: var(--zfp-surface-3);
    gap: 2px;
  }
  .segmented button {
    height: 30px;
    padding: 0 12px;
    border: none;
    border-radius: 15px;
    background: transparent;
    color: var(--zfp-text-2);
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: background 0.15s var(--zfp-ease), color 0.15s;
  }
  .segmented button.active {
    background: var(--zfp-surface);
    color: var(--zfp-text);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  }
`,Xa=1e-6,Za=(e,t)=>Math.round(e/t)*t,Qa=e=>Math.round(e*1e6)/1e6+0,$a=e=>Number.isFinite(e)&&e>0;function eo(e,t){return $a(t)?{x:Qa(Za(e.x,t)),y:Qa(Za(e.y,t))}:{x:e.x,y:e.y}}function to(e,t){let n=e.b.x-e.a.x;if(Math.abs(n)<Xa)return null;let r=(t-e.a.x)/n;return r<-1e-6||r>1.000001?null:{x:t,y:e.a.y+r*(e.b.y-e.a.y)}}function no(e,t){let n=e.b.y-e.a.y;if(Math.abs(n)<Xa)return null;let r=(t-e.a.y)/n;return r<-1e-6||r>1.000001?null:{x:e.a.x+r*(e.b.x-e.a.x),y:t}}function ro(e,t){let n=null,r=1/0;for(let i of e){if(!i)continue;let e=O(i,t);e<r&&(n=i,r=e)}return n}function io(e,t,n,r){if(!r.gridOn||!$a(r.grid))return t;let i=r.anchor;if(i){let t=ro([to(e,i.x),no(e,i.y)].filter(e=>e!==null&&O(e,n)<=r.tolerance),n);if(t)return t}let a=r.grid;return ro([to(e,Math.floor(t.x/a)*a),to(e,Math.ceil(t.x/a)*a),no(e,Math.floor(t.y/a)*a),no(e,Math.ceil(t.y/a)*a)],t)}function ao(e,t){if(t.disabled)return{pt:e,kind:`none`};let n=e=>t.exclude?.some(t=>O(t,e)<Xa)??!1;if(t.objectsOn){let r=null,i=t.tolerance;for(let a of t.vertices){if(n(a))continue;let t=O(a,e);t<=i&&(r=a,i=t)}if(r)return{pt:{x:r.x,y:r.y},kind:`vertex`};let a=t.walls.filter(e=>!e.curve&&!n(e.a)&&!n(e.b)).map(t=>{let n=A(e,t.a,t.b),r={x:n.x,y:n.y};return{w:t,on:r,d:O(r,e)}}).filter(e=>e.d<=t.tolerance).sort((e,t)=>e.d-t.d);for(let n of a){let r=io(n.w,n.on,e,t);if(r)return{pt:{x:Qa(r.x),y:Qa(r.y)},kind:`wall`}}}if(!t.gridOn||!$a(t.grid))return{pt:e,kind:`none`};let r=t.anchor;if(r){let n=Math.abs(e.y-r.y),i=Math.abs(e.x-r.x);if(Math.min(n,i)<=t.tolerance){let a=eo(e,t.grid);return{pt:n<=i?{x:a.x,y:r.y}:{x:r.x,y:a.y},kind:`axis`}}}return{pt:eo(e,t.grid),kind:`grid`}}function oo(e,t,n={}){let r=t.objectsOn&&!n.gridOnly;return{grid:t.grid,tolerance:t.tolerance,gridOn:t.gridOn,objectsOn:r,vertices:r&&e?[...e.walls.flatMap(e=>[e.a,e.b]),...e.rooms.flatMap(e=>e.points)]:[],walls:r&&e?e.walls.filter(e=>!e.curve):[],anchor:n.anchor??null,disabled:n.free,exclude:n.exclude}}function so(e){let t=e&&typeof e==`object`&&!Array.isArray(e)?e:{};return{snapGrid:typeof t.snapGrid!=`boolean`||t.snapGrid,snapObjects:typeof t.snapObjects!=`boolean`||t.snapObjects}}var co=[.05,.1,.2,.25,.5,1,2,5,10,20,50,100,200,500];function lo(e,t,n=6){let r=$a(e)?e:.25,i=e=>Math.abs(e/r-Math.round(e/r))<1e-6,a=[r,...co.filter(e=>e>r+1e-9&&i(e))],o=a.find(e=>e*t>=n)??a[a.length-1];return{minor:o,major:o<1?1:o*5}}var uo=4,fo=e=>`${e.toFixed(e<10?2:1)} m`,po=e=>String(Math.round(e*100)/100+0),mo=e=>`${po(e.x)}, ${po(e.y)}`;function ho(e,t){let n=e.toScreen(t),r=mo(t),i=r.length*6.5+10;return b`<g class="coord" transform="translate(${n.x+12} ${n.y+14})">
    <rect width=${i} height="18" rx="4"></rect>
    <text x="5" y="13">${r}</text>
  </g>`}function go(e,t,n=!1){if(!t)return S;let r=e.toScreen(t.pt),i=n?ho(e,t.pt):S;switch(t.kind){case`vertex`:return b`<rect class="snap vertex" x=${r.x-6} y=${r.y-6} width="12" height="12" rx="2"></rect>${i}`;case`wall`:return b`<path class="snap wall" d="M${r.x} ${r.y-7}L${r.x+7} ${r.y}L${r.x} ${r.y+7}L${r.x-7} ${r.y}Z"></path>${i}`;case`axis`:return b`<circle class="snap axis" cx=${r.x} cy=${r.y} r="6"></circle>${i}`;default:return b`<circle class="snap grid" cx=${r.x} cy=${r.y} r="3.5"></circle>${i}`}}function _o(e,t,n,r=fo(O(t,n))){let i=e.toScreen(t),a=e.toScreen(n),o=(i.x+a.x)/2,s=(i.y+a.y)/2,c=r.length*7+14;return b`<g class="dim" transform="translate(${o} ${s-16})">
    <rect x=${-c/2} y="-11" width=${c} height="22" rx="11"></rect>
    <text text-anchor="middle" dy="4">${r}</text>
  </g>`}function vo(e,t,n,r=`rubber`){let i=e.toScreen(t),a=e.toScreen(n);return b`<line class=${r} x1=${i.x} y1=${i.y} x2=${a.x} y2=${a.y}></line>`}function yo(e,t){let n=t[0],r=1/0;for(let i=0,a=t.length-1;i<t.length;a=i++){let o=A(e,t[a],t[i]),s=O(o,e);s<r&&(r=s,n=o)}return n}function bo(e,t,n){if(j(e,t))return e;let r=yo(e,t),i=ct(t),a=D(i,r),o=Math.hypot(a.x,a.y);if(o===0)return i;let s=Math.min(10/n,o),c=E(r,{x:a.x/o*s,y:a.y/o*s});return j(c,t)?c:i}function xo(e,t,n,r){let i=e.walls.find(e=>e.id===t),a=i?.openings?.find(e=>e.id===n);if(!i||!a)return null;let o=O(i.a,i.b);if(o<=0)return null;let s=a.width/2/o,c=s,l=1-s;for(let e of i.openings){if(e.id===n)continue;let t=e.width/2/o+s+1e-9;e.offset<a.offset?c=Math.max(c,e.offset+t):l=Math.min(l,e.offset-t)}return c>l?null:Math.min(l,Math.max(c,A(r,i.a,i.b).t))}function So(e,t){if(t.kind===`wall`){let n=e.walls.find(e=>e.id===t.id);return n?{a:n.a,b:n.b,control:n.curve??null}:null}let n=e.rooms.find(e=>e.id===t.id);return n?{a:n.points[t.edge],b:n.points[(t.edge+1)%n.points.length],control:n.curves?.[t.edge]??null}:null}function Co(e){return e.control?dt(e.a,e.b,e.control):k(e.a,e.b,.5)}function wo(e,t,n,r,i,a){let o=st(i,r.a,r.b)<=a?void 0:ft(r.a,r.b,i);return n.kind===`wall`?xi(e,t,n.id,o):Si(e,t,n.id,n.edge,o)}function To(e,t){if(t.length!==1)return null;let n=e.walls.find(e=>e.id===t[0]);if(n)return{kind:`wall`,wall:n};let r=e.rooms.find(e=>e.id===t[0]);return r?{kind:`room`,room:r}:null}function Eo(e){return e?e.kind===`device`?z+e.ieee:e.kind===`wall`||e.kind===`room`||e.kind===`item`||e.kind===`text`?e.id:null:null}var Do=22;function Oo(e,t){if(!e.roof||e.roof.shape===`flat`)return null;let n=P(e),r=ct(n),i=e.roof.ridgeAngleDeg*Math.PI/180,a={x:Math.cos(i),y:Math.sin(i)},o=Math.max(...n.map(e=>(e.x-r.x)*a.x+(e.y-r.y)*a.y))+Do/t;return{x:r.x+a.x*o,y:r.y+a.y*o}}function ko(e,t,n){let r=ct(P(e)),i=Math.atan2(t.y-r.y,t.x-r.x)*180/Math.PI;return((n?i:Math.round(i/15)*15)%360+360)%360}function Ao(e,t,n,r,i){let a=t.rooms.find(e=>e.id===n);return a?.roof?Ti(e,t.id,n,{...a.roof,ridgeAngleDeg:ko(a,r,i)}):e}function jo(e,t){let n=t({x:(e.minX+e.maxX)/2,y:e.minY});return{base:n,knob:{x:n.x,y:n.y-28}}}var Mo=(e,t)=>Math.atan2(t.y-e.y,t.x-e.x)*180/Math.PI;function No(e,t,n,r){let i=Mo(e,n)-t,a=i-360*Math.ceil((i-180)/360);return r?a:Math.round(a/15)*15}var Po=class{constructor(){this.id=`select`,this.drag=null,this.snap=null}cursor(){let e=this.drag?.kind;return e===`move`||e===`device`||e===`opening`||e===`rotate`||e===`curve`||e===`ridge`?`grabbing`:`default`}groupDrag(e,t,n,r,i=null){let a=e.length===1?r.floor.items?.find(t=>t.id===e[0]):void 0;return{kind:`move`,ids:e,start:t,startScreen:n,moved:!1,anchor:a?{x:a.x,y:a.y}:r.snapGrid(t,!1),ieee:i}}groupDelta(e,t,n,r){return D(r.snapGrid(D(t,D(e.start,e.anchor)),n),e.anchor)}down(e,t){let n=t.hitTest(e),r=t.world(e),i={x:e.clientX,y:e.clientY},a=t.selection;if(n?.kind===`selrotate`){let e=Jr(t.project,t.floor,a);if(!e)return;let n=Dt(e);this.drag={kind:`rotate`,ids:a,center:n,from:Mo(n,r),deg:0,current:r,startScreen:i,moved:!1};return}if(n?.kind===`vertex`){this.drag={kind:`vertex`,ref:n.ref,start:n.pt,startScreen:i,moved:!1};return}if(n?.kind===`curve`){let e=So(t.floor,n.ref),a=e?D(Co(e),r):{x:0,y:0};this.drag={kind:`curve`,ref:n.ref,startScreen:i,moved:!1,offset:a};return}if(n?.kind===`ridge`){this.drag={kind:`ridge`,roomId:n.roomId,startScreen:i,moved:!1};return}if(n?.kind===`opening`){this.drag={kind:`opening`,wallId:n.wallId,openingId:n.openingId,startScreen:i,moved:!1};return}if(n?.kind===`label`){if(a.length>1&&a.includes(n.roomId)){this.drag=this.groupDrag(a,r,i,t);return}a.includes(n.roomId)||t.select([n.roomId]);let e=t.floor.rooms.find(e=>e.id===n.roomId),o=e?wt(e,t.vp.scale):r;this.drag={kind:`label`,roomId:n.roomId,startScreen:i,moved:!1,offset:D(o,r)};return}let o=Eo(n);if(n&&o){let s=a;if(e.shiftKey){if(a.includes(o)){t.select(a.filter(e=>e!==o));return}s=[...a,o],t.select(s)}else a.includes(o)||(s=[o],t.select(s));if(n.kind===`device`&&s.length===1){let e=t.project.placements[n.ieee];this.drag={kind:`device`,ieee:n.ieee,startScreen:i,moved:!1,offset:D(r,e)};return}this.drag=this.groupDrag(s,r,i,t,n.kind===`device`&&!e.shiftKey?n.ieee:null)}else this.drag={kind:`marquee`,start:r,startScreen:i,current:r,additive:e.shiftKey}}moved(e,t){return Math.hypot(e.clientX-t.x,e.clientY-t.y)>uo}move(e,t){let n=this.drag;if(!n)return;let r=t.world(e);if(n.kind===`marquee`)n.current=r,t.redraw();else if(n.moved||this.moved(e,n.startScreen)){if(n.moved=!0,n.kind===`move`)t.setPreview(Ii(t.project,t.floor.id,n.ids,this.groupDelta(n,r,e.shiftKey,t)));else if(n.kind===`vertex`)this.snap=t.snap(r,{exclude:[n.start],free:e.shiftKey}),t.setPreview(Hi(t.project,t.floor.id,n.ref,this.snap.pt));else if(n.kind===`device`)t.setPreview(Gi(t.project,n.ieee,t.snapGrid(D(r,n.offset),e.shiftKey)));else if(n.kind===`label`){let e=t.floor.rooms.find(e=>e.id===n.roomId);e&&t.setPreview(Ni(t.project,t.floor.id,n.roomId,bo(E(r,n.offset),P(e),t.vp.scale)))}else if(n.kind===`opening`){let e=xo(t.floor,n.wallId,n.openingId,r);e!==null&&t.setPreview(gi(t.project,t.floor.id,n.wallId,n.openingId,{offset:e}))}else if(n.kind===`rotate`)n.current=r,n.deg=No(n.center,n.from,r,e.shiftKey),t.setPreview(zi(t.project,t.floor.id,n.ids,n.center,n.deg));else if(n.kind===`curve`){let e=So(t.floor,n.ref);e&&t.setPreview(wo(t.project,t.floor.id,n.ref,e,E(r,n.offset),8/t.vp.scale))}else n.kind===`ridge`&&t.setPreview(Ao(t.project,t.floor,n.roomId,r,e.shiftKey))}}up(e,t){let n=this.drag;if(this.drag=null,this.snap=null,!n)return;if(n.kind===`marquee`){this.moved(e,n.startScreen)?t.select(Fo(t,n.start,n.current,n.additive?t.selection:[])):n.additive||t.select([]),t.redraw();return}if(!n.moved){n.kind===`device`||n.kind===`move`&&n.ieee?t.emit(`zfp-device-click`,{ieee:n.ieee}):n.kind===`opening`&&!t.selection.includes(n.wallId)&&t.select([n.wallId]);return}let r=t.world(e);if(t.setPreview(null),n.kind===`curve`){let e=So(t.floor,n.ref);e&&t.commit(i=>wo(i,t.floor.id,n.ref,e,E(r,n.offset),8/t.vp.scale))}else if(n.kind===`ridge`)t.commit(i=>Ao(i,t.floor,n.roomId,r,e.shiftKey));else if(n.kind===`rotate`){let i=No(n.center,n.from,r,e.shiftKey);i&&t.commit(e=>zi(e,t.floor.id,n.ids,n.center,i))}else if(n.kind===`label`){let e=t.floor.rooms.find(e=>e.id===n.roomId);if(e){let i=bo(E(r,n.offset),P(e),t.vp.scale);t.commit(e=>Ni(e,t.floor.id,n.roomId,i))}}else if(n.kind===`opening`){let e=xo(t.floor,n.wallId,n.openingId,r);e!==null&&t.commit(r=>gi(r,t.floor.id,n.wallId,n.openingId,{offset:e}))}else if(n.kind===`move`){let i=this.groupDelta(n,r,e.shiftKey,t);(i.x||i.y)&&t.commit(e=>Ii(e,t.floor.id,n.ids,i))}else if(n.kind===`vertex`){let i=t.snap(r,{exclude:[n.start],free:e.shiftKey}).pt;t.commit(e=>Hi(e,t.floor.id,n.ref,i))}else if(n.kind===`device`){let i=t.snapGrid(D(r,n.offset),e.shiftKey);t.commit(e=>Gi(e,n.ieee,i))}}dblclick(e,t){let n=t.hitTest(e);n?.kind===`opening`&&t.commit(e=>_i(e,t.floor.id,n.wallId,n.openingId))}key(e,t){let n=t.selection;if((e.key===`Delete`||e.key===`Backspace`)&&n.length){let{geom:e,devices:r}=Kr(n);return t.commit(n=>{let i=Pi(n,t.floor.id,e);for(let e of r)i=Ki(i,e);return i}),t.select([]),!0}if(e.key.startsWith(`Arrow`)&&n.length){let r=t.gridSize*(e.shiftKey?10:1),i={x:e.key===`ArrowLeft`?-r:e.key===`ArrowRight`?r:0,y:e.key===`ArrowUp`?-r:e.key===`ArrowDown`?r:0};return t.commit(e=>Ii(e,t.floor.id,n,i)),!0}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()===`d`){let e=t.floor.walls.filter(e=>n.includes(e.id)),r=(t.floor.labels??[]).filter(e=>n.includes(e.id));if(!e.length&&!r.length)return!1;let i={x:t.gridSize*2,y:t.gridSize*2},a=[];return t.commit(n=>{let o=di(n,t.floor.id,e.map(e=>({...e,a:E(e.a,i),b:E(e.b,i),...e.curve?{curve:E(e.curve,i)}:{}}))),s=r.map(()=>B()),c=o.project;return r.forEach((e,n)=>{c=ji(c,t.floor.id,{...e,id:s[n],x:e.x+i.x,y:e.y+i.y})}),a=[...o.ids,...s],c}),t.select(a),!0}return e.key===`Escape`&&n.length?(t.select([]),!0):!1}cancel(e){this.drag=null,this.snap=null,e.setPreview(null)}overlay(e){let t=this.drag;if(t?.kind===`marquee`){let n=e.toScreen(t.start),r=e.toScreen(t.current);return b`<rect class="marquee" x=${Math.min(n.x,r.x)} y=${Math.min(n.y,r.y)}
        width=${Math.abs(n.x-r.x)} height=${Math.abs(n.y-r.y)}></rect>`}if(t?.kind===`rotate`&&t.moved){let n=e.toScreen(t.center),r=e.toScreen(t.current);return b`<line class="rubber" x1=${n.x} y1=${n.y} x2=${r.x} y2=${r.y}></line>
        <circle class="chain-pt" cx=${n.x} cy=${n.y} r="4"></circle>
        ${_o(e,t.current,t.current,`${Math.round(t.deg*10)/10}°`)}`}return t?.kind===`vertex`?go(e,this.snap,!0):S}};function Fo(e,t,n,r){let i=Math.min(t.x,n.x),a=Math.max(t.x,n.x),o=Math.min(t.y,n.y),s=Math.max(t.y,n.y),c=e=>e.x>=i&&e.x<=a&&e.y>=o&&e.y<=s,l=new Set(r);for(let t of e.floor.walls)N(t).every(c)&&l.add(t.id);for(let t of e.floor.rooms)P(t).every(c)&&l.add(t.id);for(let t of e.floor.items??[])Pn(t).every(c)&&l.add(t.id);if(e.labelsVisible!==!1)for(let t of e.floor.labels??[])Wn(t,e.vp.scale)&&Un(t).every(c)&&l.add(t.id);if(!e.devicesHidden)for(let[t,n]of Object.entries(e.project.placements))n.floorId===e.floor.id&&c(n)&&l.add(z+t);return[...l]}var Io=class{constructor(){this.id=`wall`,this.chain=[],this.hover=null}cursor(){return`crosshair`}down(e,t){if(e.button===2){this.finish(t);return}let n=this.chain[this.chain.length-1]??null,r=t.snap(t.world(e),{anchor:n,free:e.shiftKey}).pt;if(!n){this.chain=[r],t.redraw();return}if(O(r,n)<1e-6)return;let i=gt(t.wallHeight,t.floor.height);t.commit(e=>di(e,t.floor.id,[{a:n,b:r,thickness:t.wallThickness,material:t.wallMaterial,...i===void 0?{}:{height:i}}]).project),this.chain.length>=2&&O(r,this.chain[0])<1e-6?this.chain=[]:this.chain.push(r)}move(e,t){let n=this.chain[this.chain.length-1]??null;this.hover=t.snap(t.world(e),{anchor:n,free:e.shiftKey}),t.redraw()}up(){}dblclick(e,t){this.finish(t)}finish(e){this.chain=[],e.redraw()}key(e,t){return(e.key===`Enter`||e.key===`Escape`)&&this.chain.length?(this.finish(t),!0):e.key===`Backspace`&&this.chain.length?(this.chain.pop(),t.redraw(),!0):!1}cancel(e){this.chain=[],this.hover=null,e.redraw()}overlay(e){let t=this.chain[this.chain.length-1],n=[];if(t&&this.hover&&(n.push(vo(e,t,this.hover.pt,`rubber wall-preview`)),n.push(_o(e,t,this.hover.pt))),t){let r=e.toScreen(t);n.push(b`<circle class="chain-pt" cx=${r.x} cy=${r.y} r="4"></circle>`)}return n.push(go(e,this.hover,!0)),b`${n}`}},Lo=class{constructor(){this.id=`room`,this.pts=[],this.hover=null,this.face=null,this.before=[]}get hoveredFace(){return this.face}cursor(){return`crosshair`}down(e,t){this.before=[...this.before.slice(-1),this.pts.length],this.face=null;let n=t.snap(t.world(e),{anchor:this.pts[this.pts.length-1]??null,free:e.shiftKey}).pt,r=10/t.vp.scale;this.pts.length>=3&&O(n,this.pts[0])<=r?this.close(t):this.pts.length&&O(n,this.pts[this.pts.length-1])<1e-6||(this.pts.push(n),t.redraw())}faceUnder(e,t){return vr(_r(fr(e.floor.walls),e.floor.rooms),t)}close(e){this.pts.length<3||this.create(e,this.pts)}create(e,t){let n=`${e.t(`inspector.room`)} ${e.floor.rooms.length+1}`,r=``;e.commit(i=>{let a=yi(i,e.floor.id,n,t);return r=a.id,a.project}),this.pts=[],r&&e.select([r]),e.redraw()}move(e,t){this.hover=t.snap(t.world(e),{anchor:this.pts[this.pts.length-1]??null,free:e.shiftKey}),this.face=this.pts.length?null:this.faceUnder(t,t.world(e)),t.redraw()}up(){}dblclick(e,t){if(this.before.length===2&&this.before[0]===0){let n=this.faceUnder(t,t.world(e));if(n){this.face=null,this.before=[],this.create(t,n);return}this.pts=[],this.before=[],t.redraw()}else this.close(t)}key(e,t){return e.key===`Enter`&&this.pts.length>=3?(this.close(t),!0):e.key===`Escape`&&this.pts.length?(this.pts=[],t.redraw(),!0):e.key===`Backspace`&&this.pts.length?(this.pts.pop(),t.redraw(),!0):!1}cancel(e){this.pts=[],this.hover=null,this.face=null,this.before=[],e.redraw()}overlay(e){if(!this.pts.length)return b`${this.face?b`<polygon class="face-hover" points=${this.face.map(t=>{let n=e.toScreen(t);return`${n.x},${n.y}`}).join(` `)}></polygon>`:S}${go(e,this.hover,!0)}`;let t=this.hover?[...this.pts,this.hover.pt]:this.pts,n=t.map(t=>e.toScreen(t)),r=t.length>=3?M(t):0,i=n[0],a=[];for(let n=0;n<t.length-1;n++)a.push(_o(e,t[n],t[n+1]));return t.length>=3&&a.push(_o(e,t[t.length-1],t[0])),b`
      <polygon class="room-preview" points=${n.map(e=>`${e.x},${e.y}`).join(` `)}></polygon>
      ${this.pts.length>=3?b`<circle class="close-target" cx=${i.x} cy=${i.y} r="9"></circle>`:S}
      ${a}
      ${r>0?_o(e,t[0],t[Math.floor(t.length/2)],`${r.toFixed(1)} m²`):S}
      ${go(e,this.hover,!0)}`}},Ro=class{constructor(){this.id=`door`,this.hoverWallId=null,this.hoverOffset=.5,this.hoverValid=!1}cursor(){return this.hoverWallId&&this.hoverValid?`copy`:`not-allowed`}nearestWall(e,t){let n=null;for(let r of e.floor.walls){if(r.curve)continue;let i=A(t,r.a,r.b),a=O(i,t);a<=r.thickness/2+10/e.vp.scale&&(!n||a<n.d)&&(n={wall:r,offset:i.t,d:a})}if(!n)return null;let r=O(n.wall.a,n.wall.b),i=r>0?Math.min(.5,kr/2/r):.5;return{wall:n.wall,offset:Math.min(1-i,Math.max(i,n.offset))}}down(e,t){if(e.button!==0)return;let n=this.nearestWall(t,t.world(e));if(!n)return;let r=null;t.commit(e=>{let i=hi(e,t.floor.id,n.wall.id,n.offset);return r=i.id,i.project}),r&&t.select([n.wall.id]),this.hoverValid=!1}move(e,t){let n=this.nearestWall(t,t.world(e));this.hoverWallId=n?.wall.id??null,this.hoverOffset=n?.offset??.5,this.hoverValid=!!n&&hi(t.project,t.floor.id,n.wall.id,n.offset).id!==null,t.redraw()}up(){}key(){return!1}cancel(e){this.hoverWallId=null,this.hoverValid=!1,e.redraw()}overlay(e){if(!this.hoverWallId||!this.hoverValid)return S;let t=e.floor.walls.find(e=>e.id===this.hoverWallId);if(!t)return S;let n=e.toScreen(k(t.a,t.b,this.hoverOffset));return b`<circle class="door-hover" cx=${n.x} cy=${n.y} r="6"></circle>`}},zo=class{constructor(){this.id=`skylight`,this.start=null,this.current=null}room(e){return e.floor.rooms.find(t=>e.selection.includes(t.id)&&t.roof)}cursor(e){return this.room(e)?`crosshair`:`not-allowed`}down(e,t){e.button===0&&this.room(t)&&(this.start=t.snap(t.world(e),{gridOnly:!0,free:e.shiftKey}).pt,this.current=this.start)}move(e,t){this.start&&(this.current=t.snap(t.world(e),{gridOnly:!0,free:e.shiftKey}).pt,t.redraw())}corners(){if(!this.start||!this.current)return null;let e=Math.min(this.start.x,this.current.x),t=Math.max(this.start.x,this.current.x),n=Math.min(this.start.y,this.current.y),r=Math.max(this.start.y,this.current.y);return t-e<.1||r-n<.1?null:[{x:e,y:n},{x:t,y:n},{x:t,y:r},{x:e,y:r}]}up(e,t){let n=this.room(t),r=this.corners();this.start=this.current=null,t.redraw(),n&&r&&wr(r,P(n))&&t.commit(e=>Ei(e,t.floor.id,n.id,r).project)}key(e,t){return e.key===`Escape`&&this.start?(this.cancel(t),!0):!1}cancel(e){this.start=this.current=null,e.redraw()}overlay(e){let t=this.corners();return t?b`<polygon class="skylight-preview" points=${t.map(t=>e.toScreen(t)).map(e=>`${e.x},${e.y}`).join(` `)}></polygon>`:S}},Bo=class{constructor(){this.id=`item`,this.hover=null}cursor(){return`copy`}down(e,t){if(e.button!==0)return;let n=t.snapGrid(t.world(e),e.shiftKey),r=t.itemType,i=``;t.commit(e=>{let a=ki(e,t.floor.id,r,n,t.t(`item.${r}`));return i=a.id,a.project}),i&&t.select([i])}move(e,t){this.hover=t.snapGrid(t.world(e),e.shiftKey),t.redraw()}up(){}key(){return!1}cancel(e){this.hover=null,e.redraw()}overlay(e){if(!this.hover)return S;let t=F[e.itemType],n=e.toScreen(this.hover),r=t.width*e.vp.scale,i=t.depth*e.vp.scale;return b`<rect class="item-ghost" x=${n.x-r/2} y=${n.y-i/2} width=${r} height=${i} rx="3"></rect>`}},Vo=class{constructor(){this.id=`text`,this.hover=null,this.placed=null}cursor(){return`text`}down(e,t){if(e.button!==0)return;let n=t.snapGrid(t.world(e),e.shiftKey),r=B(),i=t.t(`text.default`);t.commit(e=>ji(e,t.floor.id,{id:r,text:i,x:n.x,y:n.y,size:Fn,rotation:0})),t.select([r]),this.placed=r}move(e,t){this.hover=t.snapGrid(t.world(e),e.shiftKey),t.redraw()}up(e,t){let n=this.placed;this.placed=null,n&&t.emit(`zfp-text-placed`,{id:n})}key(){return!1}cancel(e){this.placed=null,this.hover=null,e.redraw()}overlay(e){return this.hover?b`<polygon class="text-ghost" points=${Un({id:``,text:e.t(`text.default`),x:this.hover.x,y:this.hover.y,size:Fn,rotation:0}).map(t=>e.toScreen(t)).map(e=>`${e.x},${e.y}`).join(` `)}></polygon>`:S}},Ho=class{constructor(e){this.id=e,this.a=null,this.b=null,this.hover=null,this.done=!1}cursor(){return`crosshair`}down(e,t){let n=t.snap(t.world(e),{anchor:this.done?null:this.a,free:e.shiftKey||this.id===`calibrate`}).pt;!this.a||this.done?(this.a=n,this.b=null,this.done=!1):(this.b=n,this.done=!0,this.complete(t)),t.redraw()}complete(e){}move(e,t){this.hover=t.snap(t.world(e),{anchor:this.done?null:this.a,free:e.shiftKey||this.id===`calibrate`}),t.redraw()}up(){}key(e,t){return e.key===`Escape`&&this.a?(this.cancel(t),!0):!1}cancel(e){this.a=this.b=null,this.hover=null,this.done=!1,e.redraw()}overlay(e){let t=this.b??(this.a&&!this.done?this.hover?.pt:null);if(!this.a)return go(e,this.hover,!0);let n=e.toScreen(this.a);return b`
      ${t?vo(e,this.a,t,`rubber measure`):S}
      <circle class="chain-pt" cx=${n.x} cy=${n.y} r="4"></circle>
      ${t?b`<circle class="chain-pt" cx=${e.toScreen(t).x} cy=${e.toScreen(t).y} r="4"></circle>`:S}
      ${t?_o(e,this.a,t):S}
      ${this.done?S:go(e,this.hover,!0)}`}},Uo=class extends Ho{constructor(){super(`measure`)}},Wo=class extends Ho{constructor(){super(`calibrate`)}complete(e){this.a&&this.b&&O(this.a,this.b)>.001&&e.emit(`zfp-calibrate`,{a:this.a,b:this.b})}},Go=class{constructor(){this.id=`pan`}cursor(){return`grab`}down(){}move(){}up(){}key(){return!1}cancel(){}overlay(){return S}},Ko=class{constructor(){this.id=`image`,this.drag=null}cursor(){return this.drag?`grabbing`:`move`}down(e,t){let n=t.floor.background;n&&(this.drag={start:t.world(e),origin:{x:n.x,y:n.y}})}target(e,t){if(!this.drag)return null;let n=t.world(e);return{x:this.drag.origin.x+n.x-this.drag.start.x,y:this.drag.origin.y+n.y-this.drag.start.y}}withBg(e,t,n){return{...e,floors:e.floors.map(e=>e.id===t.floor.id&&e.background?{...e,background:{...e.background,...n}}:e)}}move(e,t){let n=this.target(e,t);n&&t.setPreview(this.withBg(t.project,t,n))}up(e,t){let n=this.target(e,t);this.drag=null,t.setPreview(null),n&&t.commit(e=>this.withBg(e,t,n))}key(){return!1}cancel(e){this.drag=null,e.setPreview(null)}overlay(){return S}},qo=2;function Jo(e,t,n){if(![e.x,e.y,e.w,e.h].every(Number.isFinite))return null;let r=Math.max(0,e.x),i=Math.max(0,e.y),a=Math.min(t,e.x+e.w),o=Math.min(n,e.y+e.h);if(a-r<=0||o-i<=0)return null;let s={x:r,y:i,w:a-r,h:o-i};return s.x<=.5&&s.y<=.5&&s.w>=t-.5&&s.h>=n-.5?void 0:s}var Yo=(e,t,n)=>Math.min(n,Math.max(t,e)),Xo=class{constructor(){this.id=`crop`,this.rect=null,this.drag=null}seed(e){let t=e.floor.background;return t?t.crop?{...t.crop}:{x:0,y:0,w:t.width,h:t.height}:null}cursor(){return this.drag?`grabbing`:`crosshair`}imageOrigin(e){return li(e.floor.background)}toImagePx(e,t){let n=e.floor.background,r=this.imageOrigin(e);return{x:(t.x-r.x)/n.scale,y:(t.y-r.y)/n.scale}}down(e,t){let n=t.floor.background;if(!n||(this.rect||=this.seed(t),!this.rect))return;let r=this.toImagePx(t,t.world(e)),i=10/(t.vp.scale*n.scale),a=this.rect,o=(e,t)=>Math.abs(e-t)<=i,s=r.x>=a.x-i&&r.x<=a.x+a.w+i,c=r.y>=a.y-i&&r.y<=a.y+a.h+i,l=c&&o(r.x,a.x),u=c&&o(r.x,a.x+a.w),d=s&&o(r.y,a.y),f=s&&o(r.y,a.y+a.h),p;if(l&&d)p=`nw`;else if(u&&d)p=`ne`;else if(l&&f)p=`sw`;else if(u&&f)p=`se`;else if(d)p=`n`;else if(f)p=`s`;else if(l)p=`w`;else if(u)p=`e`;else if(r.x>a.x&&r.x<a.x+a.w&&r.y>a.y&&r.y<a.y+a.h)p=`move`;else return;this.drag={handle:p,start:r,origin:{...a}}}resized(e,t,n){if(!this.drag)return null;let{handle:r,origin:i}=this.drag,a=e.x-this.drag.start.x,o=e.y-this.drag.start.y;if(r===`move`)return{x:Yo(i.x+a,0,Math.max(0,t-i.w)),y:Yo(i.y+o,0,Math.max(0,n-i.h)),w:i.w,h:i.h};let s=i.x,c=i.x+i.w,l=i.y,u=i.y+i.h;return r.includes(`w`)&&(s=Yo(s+a,0,c-qo)),r.includes(`e`)&&(c=Yo(c+a,s+qo,t)),r.includes(`n`)&&(l=Yo(l+o,0,u-qo)),r.includes(`s`)&&(u=Yo(u+o,l+qo,n)),{x:s,y:l,w:c-s,h:u-l}}move(e,t){let n=t.floor.background;if(!this.drag||!n)return;let r=this.resized(this.toImagePx(t,t.world(e)),n.width,n.height);r&&(this.rect=r),t.redraw()}up(){this.drag=null}dblclick(e,t){this.rect&&this.commit(t)}key(e,t){return e.key===`Enter`&&this.rect?(this.commit(t),!0):e.key===`Escape`&&(this.rect=null,t.redraw(),!0)}cancel(e){this.drag=null,this.rect=null,e.redraw()}commit(e){let t=e.floor.background;if(!t||!this.rect)return;let n=Jo(this.rect,t.width,t.height);if(this.drag=null,this.rect=null,n===null)return;let r=t.crop;(n===void 0?!r:r&&r.x===n.x&&r.y===n.y&&r.w===n.w&&r.h===n.h)?e.redraw():e.commit(t=>ui(t,e.floor.id,n))}overlay(e){let t=e.floor.background;if(!t)return S;let n=this.rect??this.seed(e);if(!n)return S;let r=this.imageOrigin(e),i=e.toScreen({x:r.x+n.x*t.scale,y:r.y+n.y*t.scale}),a=n.w*t.scale*e.vp.scale,o=n.h*t.scale*e.vp.scale;return b`
      <mask id="zfp-crop-mask" maskUnits="userSpaceOnUse" x="-100000" y="-100000" width="200000" height="200000">
        <rect x="-100000" y="-100000" width="200000" height="200000" fill="white"></rect>
        <rect x=${i.x} y=${i.y} width=${a} height=${o} fill="black"></rect></mask>
      <rect class="crop-dim" x="-100000" y="-100000" width="200000" height="200000" mask="url(#zfp-crop-mask)"></rect>
      <rect class="crop-rect" x=${i.x} y=${i.y} width=${a} height=${o}></rect>
      ${[[0,0],[.5,0],[1,0],[0,.5],[1,.5],[0,1],[.5,1],[1,1]].map(([e,t])=>b`<rect class="crop-handle"
        x=${i.x+a*e-5} y=${i.y+o*t-5} width="10" height="10" rx="2"></rect>`)}
    `}};function Zo(e){switch(e){case`wall`:return new Io;case`room`:return new Lo;case`measure`:return new Uo;case`calibrate`:return new Wo;case`pan`:return new Go;case`image`:return new Ko;case`crop`:return new Xo;case`door`:return new Ro;case`item`:return new Bo;case`text`:return new Vo;case`skylight`:return new zo;default:return new Po}}function Qo(e,t,n,r){let i=e.placements[t];return Wi(e,t,{floorId:n,x:r.x,y:r.y,height:i?.height??1,...i?.txPower===void 0?{}:{txPower:i.txPower}})}var $o=40,Z=(e,t)=>({x:t.x*e.scale+e.tx,y:t.y*e.scale+e.ty}),es=(e,t)=>({x:(t.x-e.tx)/e.scale,y:(t.y-e.ty)/e.scale});function ts(e,t,n){let r=Math.min(800,Math.max(4,e.scale*n)),i=r/e.scale;return{scale:r,tx:t.x-(t.x-e.tx)*i,ty:t.y-(t.y-e.ty)*i}}function ns(e,t,n,r=48){if(!e||t<=0||n<=0)return{scale:$o,tx:t/2,ty:n/2};let i=Math.max(e.maxX-e.minX,1),a=Math.max(e.maxY-e.minY,1),o=Math.min(800,Math.max(4,Math.min((t-2*r)/i,(n-2*r)/a))),s=(e.minX+e.maxX)/2,c=(e.minY+e.maxY)/2;return{scale:o,tx:t/2-s*o,ty:n/2-c*o}}var rs=e=>{let t=e.points.length,n=`M${e.points[0].x} ${e.points[0].y}`;for(let r=0;r<t;r++){let i=e.points[(r+1)%t],a=e.curves?.[r];n+=a?` Q${a.x} ${a.y} ${i.x} ${i.y}`:` L${i.x} ${i.y}`}return`${n} Z`},is=e=>`M${e.a.x} ${e.a.y} Q${e.curve.x} ${e.curve.y} ${e.b.x} ${e.b.y}`,as=`application/x-zigbee-floorplan-device`,os=.6,ss=15,cs=8,ls=6,us=class extends C{static{this.properties={project:{attribute:!1},floorId:{attribute:!1},network:{attribute:!1},rf:{attribute:!1},editable:{type:Boolean},tool:{attribute:!1},layers:{attribute:!1},linkMode:{attribute:!1},selection:{attribute:!1},placing:{attribute:!1},imageUrls:{attribute:!1},site:{attribute:!1},t:{attribute:!1},wallMaterial:{attribute:!1},wallThickness:{attribute:!1},wallHeight:{attribute:!1},itemType:{attribute:!1},gridSize:{attribute:!1},snapGrid:{attribute:!1},snapObjects:{attribute:!1},highlight:{attribute:!1},editHint:{attribute:!1},_vp:{state:!0},_preview:{state:!0},_tick:{state:!0},_hoverDevice:{state:!0},_ghost:{state:!0}}}constructor(){super(),this.toolImpl=Zo(`select`),this.viewports=/* @__PURE__ */ new Map,this.pointers=/* @__PURE__ */ new Map,this.pan=null,this.viewPress=null,this.labelPress=!1,this.pinch=null,this.spaceDown=!1,this.size={w:0,h:0},this.heatBitmaps=/* @__PURE__ */ new Map,this.buildingDrag=null,this.rafId=0,this.needsFit=!0,this.userMoved=!1,this.onPointerDown=e=>{if(e.pointerType===`mouse`&&e.button!==0&&e.button!==1&&e.button!==2)return;e.currentTarget.setPointerCapture(e.pointerId),this.renderRoot.querySelector(`.wrap`)?.focus({preventScroll:!0});let t=this.eventPoint(e);if(this.pointers.set(e.pointerId,t),this.pointers.size===2){this.toolImpl.cancel(this.host());let[e,t]=[...this.pointers.values()];this.pinch={d:O(e,t),mid:{x:(e.x+t.x)/2,y:(e.y+t.y)/2},vp:this._vp},this.pan=null;return}if(this.placing&&e.button===0){let t=this.placing;this.placeAtView(t,this.eventWorld(e),e.shiftKey)&&(this.emit(`zfp-placed`,{ieee:t}),this._ghost=null);return}if(this.site&&e.button===0){let n=this.hitTest(e);if(n?.kind===`device`){this.viewPress={ieee:n.ieee,x:t.x,y:t.y,hinted:!1};return}if(n?.kind===`building`&&(this.editable||n.label)){let r=this.shown.buildings.find(e=>e.id===n.id);this.buildingDrag={id:n.id,start:this.eventWorld(e),origin:{x:r.x,y:r.y},moved:!1,screen:t},this.labelPress=n.label;return}}let n=this.activeTool;if(e.button===1||this.spaceDown||n?.id===`pan`||!n&&!this.hitTest(e)||n?.id===`select`&&e.pointerType===`touch`&&!this.hitTest(e)){let r=!n&&this.editHint&&!!this.hitTest(e,!0);this.pan={x:t.x,y:t.y,vp:this._vp,onItem:r},this._tick++}else if(n)n.down(e,this.host()),this._tick++;else{let n=this.hitTest(e);n?.kind===`device`&&(this.viewPress={ieee:n.ieee,x:t.x,y:t.y,hinted:!1})}},this.onPointerMove=e=>{let t=this.eventPoint(e);if(this.pointers.has(e.pointerId)&&this.pointers.set(e.pointerId,t),this.pinch&&this.pointers.size>=2){let[e,t]=[...this.pointers.values()],n=O(e,t),r={x:(e.x+t.x)/2,y:(e.y+t.y)/2},i=this.pinch.vp;this.userMoved=!0;let a=ts(i,this.pinch.mid,n/this.pinch.d);this._vp={...a,tx:a.tx+r.x-this.pinch.mid.x,ty:a.ty+r.y-this.pinch.mid.y};return}if(this.buildingDrag){let n=this.buildingDrag;if(!n.moved&&Math.hypot(t.x-n.screen.x,t.y-n.screen.y)<=4||!this.editable)return;n.moved=!0;let r=this.eventWorld(e),i=e=>Math.round(e*2)/2,a={x:i(n.origin.x+r.x-n.start.x),y:i(n.origin.y+r.y-n.start.y)};this._preview=$r(this.project,n.id,a);return}if(this.viewPress){let e=this.viewPress;!e.hinted&&Math.hypot(t.x-e.x,t.y-e.y)>6&&(e.hinted=!0,this.editHint&&this.emit(`zfp-edit-hint`));return}if(this.pan){this.pan.onItem&&Math.hypot(t.x-this.pan.x,t.y-this.pan.y)>6&&(this.pan.onItem=!1,this.emit(`zfp-edit-hint`)),this.userMoved=!0,this._vp={...this.pan.vp,tx:this.pan.vp.tx+t.x-this.pan.x,ty:this.pan.vp.ty+t.y-this.pan.y};return}if(this.placing){this._ghost=this.eventWorld(e);return}let n=this.activeTool;if(n&&n.move(e,this.host()),e.pointerType===`mouse`&&!this.pointers.size){let t=this.hitTest(e),n=t?.kind===`device`?t.ieee:null;n!==this._hoverDevice&&(this._hoverDevice=n)}},this.onPointerUp=e=>{let t=!!this.pinch;if(this.pointers.delete(e.pointerId),this.pointers.size<2&&(this.pinch=null),t){if(this.pointers.size===1){let[e]=[...this.pointers.values()];this.pan={x:e.x,y:e.y,vp:this._vp}}return}if(this.buildingDrag){let e=this.buildingDrag;this.buildingDrag=null;let t=this._preview;if(this._preview=null,e.moved&&t){let n=t.buildings.find(t=>t.id===e.id);this.emit(`zfp-commit`,{fn:t=>$r(t,e.id,{x:n.x,y:n.y})})}else!e.moved&&this.labelPress&&this.emit(`zfp-open-building`,{id:e.id});return}if(this.viewPress){let e=this.viewPress;this.viewPress=null,e.hinted||this.emit(`zfp-device-click`,{ieee:e.ieee});return}if(this.pan){let t=Math.hypot(this._vp.tx-this.pan.vp.tx,this._vp.ty-this.pan.vp.ty)>3;this.pan=null,this._tick++,!t&&this.activeTool?.id===`select`&&e.pointerType===`touch`&&this.host().select([]);return}let n=this.activeTool;n&&(n.up(e,this.host()),this._tick++)},this.onDblClick=e=>{let t=this.activeTool;if(t?.id===`select`){let t=this.hitTest(e);if(t?.kind===`label`){let e=this.floor.id;this.emit(`zfp-commit`,{fn:n=>Ni(n,e,t.roomId,void 0)});return}}t?.dblclick?.(e,this.host())},this.onWheel=e=>{e.preventDefault(),this.userMoved=!0;let t=this.eventPoint(e),n=e.deltaMode===1?e.deltaY*16:e.deltaY;if(!e.ctrlKey&&Math.abs(e.deltaX)>.5){this._vp={...this._vp,tx:this._vp.tx-e.deltaX,ty:this._vp.ty-e.deltaY};return}let r=Math.exp(-n*(e.ctrlKey?.01:.0018));this._vp=ts(this._vp,t,r)},this.onContextMenu=e=>{this.editable&&e.preventDefault()},this.onKeyUp=e=>{e.code===`Space`&&(this.spaceDown=!1,this._tick++)},this.onDragOver=e=>{this.editable&&e.dataTransfer?.types.includes(`application/x-zigbee-floorplan-device`)&&(e.preventDefault(),e.dataTransfer.dropEffect=`move`,this._ghost=this.eventWorld(e))},this.onDragLeave=()=>{this._ghost=null},this.onDrop=e=>{let t=e.dataTransfer?.getData(as);this._ghost=null,t&&this.editable&&(e.preventDefault(),this.placeAtView(t,this.eventWorld(e),e.shiftKey)&&this.emit(`zfp-placed`,{ieee:t}))},this.network=null,this.rf=null,this.editable=!1,this.tool=`select`,this.layers=Zn,this.linkMode=`tree`,this.selection=[],this.placing=null,this.imageUrls={},this.site=null,this.t=e=>e,this.wallMaterial=`brick`,this.wallThickness=.15,this.wallHeight=void 0,this.itemType=`chair`,this.gridSize=.25,this.snapGrid=!0,this.snapObjects=!0,this.highlight=null,this.editHint=!1,this._vp={scale:40,tx:0,ty:0},this._preview=null,this._tick=0,this._hoverDevice=null,this._ghost=null}get shown(){return this._preview??this.project}get floor(){return this.shown?.floors.find(e=>e.id===this.floorId)}viewLayers(){let e=this.shown;if(!e)return[];if(!this.site){let t=this.floor,n=t&&e.buildings.find(e=>e.id===t.buildingId);return t&&n?[{floor:t,building:n,dx:0,dy:0}]:[]}let t=[];for(let n of e.buildings){if(!n.visible)continue;let r=U(e,n.id).find(e=>e.level===this.site.level);r&&t.push({floor:r,building:n,dx:n.x,dy:n.y})}return t}ghostLayer(){if(this.site)return null;let e=this.floor,t=this.shown;if(!e?.ghostFloorId||!t)return null;let n=t.floors.find(t=>t.id===e.ghostFloorId);if(!n||n.id===e.id)return null;let r=t.buildings.find(t=>t.id===e.buildingId),i=t.buildings.find(e=>e.id===n.buildingId);return{floor:n,dx:(i?.x??0)-(r?.x??0),dy:(i?.y??0)-(r?.y??0)}}siteShift(){if(this.site)return{x:0,y:0};let e=this.shown?.buildings.find(e=>e.id===this.floor?.buildingId);return e?{x:-e.x,y:-e.y}:{x:0,y:0}}viewPositions(){let e=new Map(this.viewLayers().map(e=>[e.floor.id,e])),t=/* @__PURE__ */ new Map;for(let[n,r]of Object.entries(this.shown?.placements??{})){let i=e.get(r.floorId);i&&t.set(n,{pt:{x:r.x+i.dx,y:r.y+i.dy},floorId:r.floorId})}return t}footprints(){if(!this.site)return[];let e=this.shown,t=new Set(this.viewLayers().map(e=>e.building.id));return e.buildings.filter(e=>e.visible).map(n=>{let r=Gr(e,n.id)??{minX:0,minY:0,maxX:6,maxY:4};return{building:n,hasLevel:t.has(n.id),box:{minX:r.minX+n.x-os,minY:r.minY+n.y-os,maxX:r.maxX+n.x+os,maxY:r.maxY+n.y+os}}})}viewKey(){return this.site?`site:${this.site.level}`:this.floorId}deviceMap(){return new Map((this.network?.devices??[]).map(e=>[e.ieee,e]))}fit(e=!0){this.userMoved=!1;let t=ns(this.contentBox(),this.size.w,this.size.h,56);this.animateTo(e?t:null,t)}zoomBy(e){this.userMoved=!0,this.animateTo({...ts(this._vp,{x:this.size.w/2,y:this.size.h/2},e)},null)}centerOn(e){this.userMoved=!0;let t=Math.max(this._vp.scale,60);this.animateTo({scale:t,tx:this.size.w/2-e.x*t,ty:this.size.h/2-e.y*t},null)}centerOnSite(e){let t=this.siteShift();this.centerOn({x:e.x+t.x,y:e.y+t.y})}centerOnDevice(e){let t=this.viewPositions().get(e);return t&&this.centerOn(t.pt),!!t}animateTo(e,t){if(cancelAnimationFrame(this.rafId),t&&!e){this._vp=t;return}if(!e)return;if(window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches){this._vp=e;return}let n=this._vp,r=performance.now(),i=t=>{let a=Math.min(1,(t-r)/260),o=1-(1-a)**3,s=Math.exp(Math.log(n.scale)+(Math.log(e.scale)-Math.log(n.scale))*o);this._vp={scale:s,tx:n.tx+(e.tx-n.tx)*o,ty:n.ty+(e.ty-n.ty)*o},a<1&&(this.rafId=requestAnimationFrame(i))};this.rafId=requestAnimationFrame(i)}contentBox(){let e=null;for(let{floor:t,dx:n,dy:r}of this.viewLayers()){let i=[...t.walls.flatMap(N),...t.rooms.flatMap(P),...(t.items??[]).flatMap(Pn),...(t.labels??[]).flatMap(Un)];if(i.push(...Object.values(this.shown.placements).filter(e=>e.floorId===t.id)),t.background&&this.layers.background&&t.background.visible){let e=t.background,n=(e.crop?.w??e.width)*e.scale,r=(e.crop?.h??e.height)*e.scale;i.push({x:e.x,y:e.y},{x:e.x+n,y:e.y+r})}e=Et(e,Tt(i.map(e=>({x:e.x+n,y:e.y+r}))))}for(let t of this.footprints())e=Et(e,t.box);return e}connectedCallback(){super.connectedCallback(),this.ro=new ResizeObserver(([e])=>{let{width:t,height:n}=e.contentRect,r=this.size,i=r.w===0;this.size={w:t,h:n},i||this.needsFit||!this.userMoved?(this.needsFit=!1,this.fit(!1)):this._vp={...this._vp,tx:this._vp.tx+(t-r.w)/2,ty:this._vp.ty+(n-r.h)/2},this.drawBase(),this._tick++}),this.updateComplete.then(()=>{let e=this.renderRoot.querySelector(`.wrap`);e&&this.ro?.observe(e)}),window.addEventListener(`keyup`,this.onKeyUp)}disconnectedCallback(){super.disconnectedCallback(),this.ro?.disconnect(),cancelAnimationFrame(this.rafId),window.removeEventListener(`keyup`,this.onKeyUp)}willUpdate(e){if(e.has(`tool`)&&this.toolImpl.id!==this.tool&&(this.toolImpl.cancel(this.host()),this.toolImpl=Zo(this.tool)),e.has(`floorId`)||e.has(`site`)){let t=e.has(`floorId`)?e.get(`floorId`):this.floorId,n=e.has(`site`)?e.get(`site`):this.site,r=n?`site:${n.level}`:t;r&&this.size.w&&this.viewports.set(r,this._vp);let i=this.viewports.get(this.viewKey());this._preview=null,this.toolImpl.cancel(this.host()),i?this._vp=i:this.size.w?this.fit(!1):this.needsFit=!0}e.has(`project`)&&e.get(`project`)===void 0&&this.size.w&&this.fit(!1)}updated(e){e.has(`rf`)&&this.refreshHeat(),(e.has(`_vp`)||e.has(`rf`)||e.has(`layers`)||e.has(`floorId`)||e.has(`gridSize`)||e.has(`snapGrid`)||e.has(`site`)||e.has(`project`))&&this.drawBase()}async refreshHeat(){let e=this.rf?.heats??[],t=/* @__PURE__ */ new Map;for(let n of e){let e=this.heatBitmaps.get(n);if(e)t.set(n,e);else if(n.rgba.length)try{t.set(n,await createImageBitmap(new ImageData(new Uint8ClampedArray(n.rgba),n.cols,n.rows)))}catch{}}for(let[e,n]of this.heatBitmaps)t.has(e)||n.close();this.heatBitmaps=t,this.drawBase()}textRgb(){let e=this.colorProbe??=this.renderRoot.querySelector(`.probe`),t=e?getComputedStyle(e).color.match(/\d+(\.\d+)?/g):null;return t?[Number(t[0]),Number(t[1]),Number(t[2])]:[30,30,30]}drawBase(){let e=this.renderRoot.querySelector(`canvas`);if(!e||!this.size.w)return;let t=window.devicePixelRatio||1,n=Math.round(this.size.w*t),r=Math.round(this.size.h*t);(e.width!==n||e.height!==r)&&(e.width=n,e.height=r);let i=e.getContext(`2d`);if(!i)return;i.setTransform(t,0,0,t,0,0),i.clearRect(0,0,this.size.w,this.size.h);let a=this._vp,[o,s,c]=this.textRgb(),{minor:l,major:u}=lo(this.gridSize,a.scale),d=es(a,{x:0,y:0}),f=es(a,{x:this.size.w,y:this.size.h}),p=(e,t)=>{i.strokeStyle=`rgba(${o},${s},${c},${t})`,i.lineWidth=1,i.beginPath();for(let t=Math.floor(d.x/e);t*e<=f.x;t++){let n=Math.round(t*e*a.scale+a.tx)+.5;i.moveTo(n,0),i.lineTo(n,this.size.h)}for(let t=Math.floor(d.y/e);t*e<=f.y;t++){let n=Math.round(t*e*a.scale+a.ty)+.5;i.moveTo(0,n),i.lineTo(this.size.w,n)}i.stroke()};if(p(l,.05),p(u,.1),this.layers.heatmap){let e=new Set(this.viewLayers().map(e=>e.floor.id)),t=this.siteShift();i.imageSmoothingEnabled=!0,i.imageSmoothingQuality=`high`,i.globalAlpha=.9;for(let n of this.rf?.heats??[]){let r=this.heatBitmaps.get(n);if(!r||!e.has(n.floorId))continue;let o=Z(a,{x:n.originX+t.x,y:n.originY+t.y});i.drawImage(r,o.x,o.y,n.cols*n.cell*a.scale,n.rows*n.cell*a.scale)}i.globalAlpha=1}}host(){let e=this;return{get project(){return e.project},get floor(){return e.project.floors.find(t=>t.id===e.floorId)},get vp(){return e._vp},get selection(){return e.selection},get wallMaterial(){return e.wallMaterial},get wallThickness(){return e.wallThickness},get wallHeight(){return e.wallHeight},get itemType(){return e.itemType},get gridSize(){return e.gridSize},get devicesHidden(){return!e.layers.devices},get labelsVisible(){return e.layers.labels},world:e=>this.eventWorld(e),toScreen:e=>Z(this._vp,e),snap:(e,t)=>this.snap(e,t),snapGrid:(e,t)=>this.gridSnap(e,t),hitTest:e=>this.hitTest(e),commit:e=>this.emit(`zfp-commit`,{fn:e}),select:e=>{this.selection=e,this.emit(`zfp-select`,{ids:e})},setPreview:e=>{this._preview=e},redraw:()=>{this._tick++},emit:(e,t)=>this.emit(e,t),t:(e,t)=>this.t(e,t)}}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}eventPoint(e){let t=this.getBoundingClientRect();return{x:e.clientX-t.left,y:e.clientY-t.top}}eventWorld(e){return es(this._vp,this.eventPoint(e))}snap(e,t={}){let n=this.project?.floors.find(e=>e.id===this.floorId);return ao(e,oo(n,{grid:this.gridSize,tolerance:cs/this._vp.scale,gridOn:this.snapGrid,objectsOn:this.snapObjects},t))}gridSnap(e,t){return t||!this.snapGrid?e:eo(e,this.gridSize)}hitTest(e,t=this.editable){let n=this.eventPoint(e),r=es(this._vp,n),i=t?this.rotateKnob():null;if(i&&O(i.knob,n)<=8)return{kind:`selrotate`};if(this.layers.devices){let e=null;for(let[t,{pt:r}]of this.viewPositions()){let i=O(Z(this._vp,r),n);i<=19&&(!e||i<e.d)&&(e={ieee:t,d:i})}if(e)return{kind:`device`,ieee:e.ieee}}if(this.site){for(let e of[...this.footprints()].reverse()){let t=Z(this._vp,{x:e.box.minX,y:e.box.minY}),r=e.building.name.length*7.2+28;if(n.x>=t.x&&n.x<=t.x+r&&n.y>=t.y-26&&n.y<=t.y)return{kind:`building`,id:e.building.id,label:!0}}for(let e of[...this.footprints()].reverse())if(r.x>=e.box.minX&&r.x<=e.box.maxX&&r.y>=e.box.minY&&r.y<=e.box.maxY)return{kind:`building`,id:e.building.id,label:!1};return null}let a=this.floor;if(!a||!t)return null;let o=To(a,this.selection);if(o?.kind===`wall`){for(let e of[`a`,`b`])if(O(Z(this._vp,o.wall[e]),n)<=8)return{kind:`vertex`,ref:{kind:`wall`,id:o.wall.id,end:e},pt:o.wall[e]}}else if(o?.kind===`room`){let e=o.room.points.findIndex(e=>O(Z(this._vp,e),n)<=8);if(e>=0)return{kind:`vertex`,ref:{kind:`room`,id:o.room.id,index:e},pt:o.room.points[e]}}let s=this.selectedCurveRefs(a),c=e=>{for(let t of e){let e=So(a,t);if(e&&O(Z(this._vp,Co(e)),n)<=8)return{kind:`curve`,ref:t}}return null},l=c(s.filter(e=>e.kind===`wall`));if(l)return l;for(let e of this.ridgeRooms(a)){let t=Oo(e,this._vp.scale);if(t&&O(Z(this._vp,t),n)<=8)return{kind:`ridge`,roomId:e.id}}if(this.doorHandlesShown)for(let e of a.walls)for(let t of e.openings??[]){let r=k(e.a,e.b,t.offset);if(O(Z(this._vp,r),n)<=8)return{kind:`opening`,wallId:e.id,openingId:t.id}}let u=c(s.filter(e=>e.kind===`room`));if(u)return u;if(this._vp.scale>=14&&this.layers.labels){let e=a.rooms.map(e=>({r:e,area:M(P(e))})).sort((e,t)=>e.area-t.area).map(({r:e})=>e);for(let t of e){let e=Z(this._vp,wt(t,this._vp.scale)),r=Math.max(36,t.name.length*7);if(n.x>=e.x-4&&n.x<=e.x+r&&n.y>=e.y-10&&n.y<=e.y+20)return{kind:`label`,roomId:t.id}}}if(this.layers.labels){let e=Gn(a.labels??[],r,this._vp.scale);if(e)return{kind:`text`,id:e}}let d=a.items??[];for(let e=d.length-1;e>=0;e--)if(j(r,Pn(d[e])))return{kind:`item`,id:d[e].id};let f=null;for(let e of a.walls){let t=N(e),n=1/0;for(let e=0;e<t.length-1;e++)n=Math.min(n,st(r,t[e],t[e+1]));let i=e.thickness/2+ls/this._vp.scale;n<=i&&(!f||n<f.d)&&(f={id:e.id,d:n})}if(f)return{kind:`wall`,id:f.id};let p=a.rooms.map(e=>({r:e,poly:P(e)})).filter(({poly:e})=>j(r,e)).sort((e,t)=>M(e.poly)-M(t.poly));return p.length?{kind:`room`,id:p[0].r.id}:null}get activeTool(){return this.editable&&!this.placing&&!this.site?this.toolImpl:null}layerAt(e){let t=this.viewLayers();if(!this.site)return t[0]??null;let n=this.footprints().find(t=>t.hasLevel&&e.x>=t.box.minX&&e.x<=t.box.maxX&&e.y>=t.box.minY&&e.y<=t.box.maxY);return n?t.find(e=>e.building.id===n.building.id)??null:null}placeAtView(e,t,n){let r=this.layerAt(t);if(!r)return!1;let i=this.gridSnap({x:t.x-r.dx,y:t.y-r.dy},n);return this.emit(`zfp-commit`,{fn:t=>Qo(t,e,r.floor.id,i)}),!0}handleKey(e){if(e.code===`Space`)return this.spaceDown||(this.spaceDown=!0,this._tick++),!0;if(e.key===`Escape`&&this.placing)return this.emit(`zfp-placed`,{ieee:null}),this._ghost=null,!0;let t=this.activeTool;return t?t.key(e,this.host()):!1}cursor(){if(this.pan||this.pinch)return`grabbing`;if(this.spaceDown)return`grab`;if(this.placing)return`copy`;if(this.buildingDrag?.moved)return`grabbing`;if(this.site)return this._hoverDevice?`pointer`:this.editable?`default`:`grab`;let e=this.activeTool;return e?e.id===`select`&&this._hoverDevice?`pointer`:e.cursor(this.host()):this._hoverDevice?`pointer`:`grab`}render(){let e=this.floor,t=this._vp,n=this.deviceMap(),r=this.viewLayers();return y`
      <div
        class="wrap"
        tabindex="0"
        style="cursor:${this.cursor()}"
        @pointerdown=${this.onPointerDown}
        @pointermove=${this.onPointerMove}
        @pointerup=${this.onPointerUp}
        @pointercancel=${this.onPointerUp}
        @pointerleave=${()=>this._ghost=this.placing?null:this._ghost}
        @dblclick=${this.onDblClick}
        @wheel=${this.onWheel}
        @contextmenu=${this.onContextMenu}
        @dragover=${this.onDragOver}
        @dragleave=${this.onDragLeave}
        @drop=${this.onDrop}
      >
        <span class="probe"></span>
        <canvas></canvas>
        <svg class="layer">
          ${e||this.site?b`
              <g transform="matrix(${t.scale} 0 0 ${t.scale} ${t.tx} ${t.ty})">
                <defs>
                  <marker id="zfp-roof-arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6"
                    orient="auto-start-reverse">
                    <path d="M0 0L10 5L0 10Z" class="roof-arrowhead"></path>
                  </marker>
                </defs>
                ${T(r,e=>e.floor.id,e=>b`<g transform="translate(${e.dx} ${e.dy})">
                    ${this.renderBackground(e.floor)}
                    ${this.renderGhostFloor()}
                    ${this.renderRooms(e.floor)}
                    ${this.renderRoofs(e.floor)}
                    ${this.renderWalls(e.floor)}
                    ${this.renderItems(e.floor)}
                    ${this.renderTextLabels(e.floor)}
                  </g>`)}
              </g>
              ${this.renderFootprints()}
              ${this.layers.devices&&this.layers.links?this.renderLinks(n):S}
              ${this.layers.labels||this.layers.measurements?r.map(e=>this.renderRoomLabels(e.floor,e.dx,e.dy,this.layers.labels,this.layers.measurements)):S}
              ${this.layers.measurements?r.map(e=>this.renderMeasurements(e.floor,e.dx,e.dy)):S}
              ${e&&!this.site?this.renderSelectionHandles(e):S}
              ${this.layers.devices&&this.layers.suggestions?this.renderSuggestions():S}
              ${this.layers.devices?this.renderDevices(n):S}
              ${this.renderGhost(n)}
              ${this.activeTool?this.activeTool.overlay(this.host()):S}`:S}
        </svg>
        <div class="scale-bar">${this.renderScaleBar()}</div>
      </div>
    `}renderBackground(e){let t=e.background,n=t&&this.imageUrls[t.imageId];if(!t||!this.layers.background||!t.visible||!n)return S;let r=t.width*t.scale,i=t.height*t.scale,a=t.crop,o=(a?.w??t.width)*t.scale,s=(a?.h??t.height)*t.scale,c=`zfp-bg-clip-${e.id}`,l=b`<image href=${n} x=${t.x-(a?a.x*t.scale:0)} y=${t.y-(a?a.y*t.scale:0)} width=${r} height=${i}
      opacity=${t.opacity} preserveAspectRatio="none"
      class=${this.tool===`image`&&this.editable?`bg editing`:`bg`}></image>`,u=a&&!(this.tool===`crop`&&this.editable)?b`<defs><clipPath id=${c}><rect x=${t.x} y=${t.y} width=${o} height=${s}></rect></clipPath></defs>
        <g clip-path=${`url(#${c})`}>${l}</g>`:l;return t.rotation?b`<g transform=${`rotate(${t.rotation} ${t.x+o/2} ${t.y+s/2})`}>${u}</g>`:u}renderRooms(e){return T(e.rooms,e=>e.id,e=>e.curves?b`<path class="room ${this.selection.includes(e.id)?`selected`:``}" d=${rs(e)}></path>`:b`<polygon class="room ${this.selection.includes(e.id)?`selected`:``}"
            points=${e.points.map(e=>`${e.x},${e.y}`).join(` `)}></polygon>`)}renderItems(e){let t=e.items??[];if(!t.length)return S;let n=this.layers.labels&&this._vp.scale>=14;return T(t,e=>e.id,e=>{let t=this.selection.includes(e.id),r=Math.min(e.width,e.depth)*.6,i=Math.max(...Pn(e).map(e=>e.y));return b`<g class="item ${t?`selected`:``}">
        <g transform=${`translate(${e.x} ${e.y}) rotate(${e.rotation})`}>
          <rect class="item-body" x=${-e.width/2} y=${-e.depth/2} width=${e.width} height=${e.depth} rx=${Math.min(e.width,e.depth)*.08}></rect>
          <svg class="item-icon" x=${-r/2} y=${-r/2} width=${r} height=${r} viewBox="0 0 24 24">
            <path d=${F[e.type].icon} fill="currentColor"></path></svg>
        </g>
        ${n&&e.name?b`<text class="item-name" x=${e.x} y=${i+12/this._vp.scale}
          font-size=${11/this._vp.scale} text-anchor="middle">${e.name}</text>`:S}
      </g>`})}renderTextLabels(e){if(!this.layers.labels)return S;let t=this._vp.scale,n=(e.labels??[]).filter(e=>Wn(e,t));if(!n.length)return S;let r=1/t;return T(n,e=>e.id,e=>{let t=this.selection.includes(e.id),n=Hn(e);return b`<g class="text-label ${t?`selected`:``}" transform=${`translate(${e.x} ${e.y}) rotate(${e.rotation})`}>
        ${t?b`<rect class="text-label-sel" x=${-n/2-3*r} y=${-e.size/2-3*r}
              width=${n+6*r} height=${e.size+6*r} rx=${2*r}></rect>`:S}
        <text font-size=${e.size} stroke-width=${Math.max(e.size*.2,2*r)}
          text-anchor="middle" dominant-baseline="central">${e.text}</text>
      </g>`})}renderRoofs(e){if(!this.layers.roof)return S;let t=1/this._vp.scale,n=this._vp.scale>=14;return T(e.rooms.filter(e=>e.roof),e=>e.id,r=>{let i=r.roof,a=(i.openings??[]).map(e=>b`<polygon class="skylight"
        points=${e.points.map(e=>`${e.x},${e.y}`).join(` `)}></polygon>`);if(i.shape===`flat`)return b`<g class="roof">${a}</g>`;let o=`zfp-roof-clip-${e.id}-${r.id}`,s=Sr(P(r),i),c=([e,n],r)=>b`<line class=${r} x1=${e.x} y1=${e.y} x2=${n.x} y2=${n.y}
        stroke-width=${1.5*t} stroke-dasharray=${`${6*t} ${4*t}`}></line>`;return b`<g class="roof">
        <defs><clipPath id=${o}><path d=${rs(r)}></path></clipPath></defs>
        <g clip-path=${`url(#${o})`}>
          ${c(s.ridge,`roof-ridge`)}
          ${s.eaves.map(e=>c(e,`roof-eave`))}
          <line class="roof-arrow" x1=${s.low.x} y1=${s.low.y} x2=${s.high.x} y2=${s.high.y}
            stroke-width=${1.25*t} marker-end="url(#zfp-roof-arrowhead)"></line>
        </g>
        ${a}
        ${n?b`<text class="roof-h" x=${s.low.x} y=${s.low.y} font-size=${10*t} dy=${-4*t}
              text-anchor="middle">${i.lowHeight.toFixed(2)} m</text>
            <text class="roof-h" x=${s.high.x} y=${s.high.y} font-size=${10*t} dy=${-4*t}
              text-anchor="middle">${i.highHeight.toFixed(2)} m</text>`:S}
      </g>`})}renderGhostFloor(){let e=this.layers.ghost?this.ghostLayer():null;return e?b`<g class="ghost-floor" transform="translate(${e.dx} ${e.dy})">
      ${T(e.floor.rooms,e=>e.id,e=>e.curves?b`<path class="ghost-room" d=${rs(e)}></path>`:b`<polygon class="ghost-room" points=${e.points.map(e=>`${e.x},${e.y}`).join(` `)}></polygon>`)}
      ${T(e.floor.walls,e=>e.id,e=>e.curve?b`<path class="ghost-wall" d=${is(e)}></path>`:b`<line class="ghost-wall" x1=${e.a.x} y1=${e.a.y} x2=${e.b.x} y2=${e.b.y}></line>`)}
    </g>`:S}renderWalls(e){let t=new Set(this.selection),n=1/this._vp.scale,r=Wa(e.walls);return b`
      ${T(e.walls.filter(e=>t.has(e.id)),e=>`sel-${e.id}`,e=>e.curve?b`<path class="wall-sel" d=${is(e)} fill="none" stroke-width=${e.thickness+6*n}></path>`:b`<line class="wall-sel" x1=${e.a.x} y1=${e.a.y} x2=${e.b.x} y2=${e.b.y}
              stroke-width=${e.thickness+6*n}></line>`)}
      ${T(e.walls,e=>e.id,t=>{let i=Kn[t.material],a=Ga(r.get(t.id)??[]),o=t.thickness<2*n,s=Ka(t),c=i.pattern===`glass`?b`<path class="wall-glass" d=${s} fill="none" stroke-width=${Math.max(t.thickness*.3,n)}></path>`:i.pattern===`dense`?b`<path class="wall-core" d=${s} fill="none" stroke-width=${Math.max(t.thickness*.25,n)}
                stroke-dasharray=${`${4*n} ${3*n}`}></path>`:null,l=`zfp-wall-clip-${e.id}-${t.id}`,u=_t(t,e)!==null;return b`<g class=${u?`${qa(t)} half`:qa(t)}>
            <path class="wall" d=${a} fill=${i.color}
              stroke=${o?i.color:`none`} stroke-width=${o?2*n-t.thickness:0}></path>
            ${c?b`<defs><clipPath id=${l}><path d=${a}></path></clipPath></defs>
                <g clip-path=${`url(#${l})`}>${c}</g>`:S}
          </g>
          ${u?this.renderHalfAxis(t):S}
          ${(t.openings??[]).map(e=>this.renderOpening(t,e,n))}`})}`}renderHalfAxis(e){return yt(e).map(e=>b`<polyline class="wall-half-axis" points=${e.map(e=>`${e.x},${e.y}`).join(` `)}></polyline>`)}renderOpening(e,t,n){let r=xt(e,t);if(!r)return S;let[i,a]=r.jambs,o=b`<line class="door-frame" x1=${i.x} y1=${i.y} x2=${a.x} y2=${a.y}
      stroke=${Kn[t.material].color} stroke-width=${Math.max(e.thickness*.5,2*n)}></line>`,s=r.swing;return s?b`${o}
      <line class="door-panel" x1=${s.hinge.x} y1=${s.hinge.y} x2=${s.leafEnd.x} y2=${s.leafEnd.y}></line>
      <path class="door-swing"
        d=${`M${s.arcStart.x} ${s.arcStart.y} A${s.radius} ${s.radius} 0 0 ${s.sweep} ${s.leafEnd.x} ${s.leafEnd.y}`}></path>`:o}renderRoomLabels(e,t,n,r,i){return this._vp.scale<14||!r&&!i?S:T(e.rooms,e=>e.id,e=>{let a=Z(this._vp,wt(e,this._vp.scale,{x:t,y:n}));return b`<g class="room-label" transform="translate(${a.x} ${a.y})">
        ${r?b`<text>${e.name}</text>`:S}
        ${i?b`<text class="area" dy=${r?14:0}>${M(P(e)).toFixed(1)} m²</text>`:S}
      </g>`})}renderMeasurements(e,t,n){let r=this._vp.scale,i={x:t,y:n};return b`<g class="measurements">${e.walls.map(t=>{let n=ar(t,r,vt(t,e));if(!n)return S;let a=t.thickness*r/2+8,o=Z(this._vp,E(n.at,i));return b`<g class="wall-dim" transform="translate(${o.x+n.normal.x*a} ${o.y+n.normal.y*a}) rotate(${n.angle})">
        <text text-anchor="middle" dy="0.35em">${n.text}</text></g>`})}${(r>=14?_r(fr(e.walls),e.rooms):[]).map(e=>{let t=Z(this._vp,E(pr(e),i));return b`<text class="face-area" x=${t.x} y=${t.y} text-anchor="middle" dy="0.35em">${M(e).toFixed(1)} m²</text>`})}</g>`}get doorHandlesShown(){return this.editable&&this.tool===`select`&&!this.site&&!this.placing}rotateKnob(){let e=this.floor;if(!e||!this.doorHandlesShown||!Yr(this.shown,e,this.selection))return null;let t=Jr(this.shown,e,this.selection);return t?jo(t,e=>Z(this._vp,e)):null}selectedCurveRefs(e){let t=To(e,this.selection);return t?.kind===`wall`?t.wall.openings?.length?[]:[{kind:`wall`,id:t.wall.id}]:t?.kind===`room`?t.room.points.map((e,n)=>({kind:`room`,id:t.room.id,edge:n})):[]}ridgeRooms(e){return!this.layers.roof||this.tool!==`select`?[]:e.rooms.filter(e=>this.selection.includes(e.id)&&e.roof&&e.roof.shape!==`flat`)}renderSelectionHandles(e){if(!this.editable||this.tool!==`select`)return S;let t=To(e,this.selection),n=t?.kind===`wall`?[t.wall.a,t.wall.b]:t?.kind===`room`?t.room.points:[],r=this.doorHandlesShown?e.walls.flatMap(e=>(e.openings??[]).map(t=>{let n=Z(this._vp,k(e.a,e.b,t.offset));return b`<circle class="door-handle" cx=${n.x} cy=${n.y} r="4.5"></circle>`})):[],i=n.map(e=>{let t=Z(this._vp,e);return b`<rect class="handle" x=${t.x-5} y=${t.y-5} width="10" height="10" rx="2"></rect>`}),a=this.rotateKnob(),o=a?b`<line class="rotate-stem" x1=${a.base.x} y1=${a.base.y} x2=${a.knob.x} y2=${a.knob.y}></line>
          <circle class="handle rotate" cx=${a.knob.x} cy=${a.knob.y} r="7"></circle>`:S;return b`${r}${this.selectedCurveRefs(e).map(t=>{let n=So(e,t);if(!n)return S;let r=Z(this._vp,Co(n));return b`<path class="handle curve" d=${`M${r.x} ${r.y-6}L${r.x+6} ${r.y}L${r.x} ${r.y+6}L${r.x-6} ${r.y}Z`}></path>`})}${i}${o}${this.ridgeRooms(e).map(e=>{let t=Oo(e,this._vp.scale),n=Oo(e,1/0);if(!t||!n)return S;let r=Z(this._vp,t),i=Z(this._vp,n);return b`<line class="ridge-stem" x1=${i.x} y1=${i.y} x2=${r.x} y2=${r.y}></line>
        <circle class="handle ridge" cx=${r.x} cy=${r.y} r="6"></circle>`})}`}renderLinks(e){let t=ha(this.network),n=Ta(this.network?.links??[],this.linkMode,t),r=this.shown.placements,i=this.viewPositions(),a=this.siteShift(),o=e=>{let t=this.shown.floors.find(t=>t.id===e);return{floor:t,building:this.shown.buildings.find(e=>e.id===t?.buildingId)}},s=this._hoverDevice??this.highlight??this.selectedDevice(),c=s&&n.some(e=>e.a===s||e.b===s)?s:null,l=[],u=[];for(let s of n){let n=r[s.a],d=r[s.b];if(!n||!d||!e.has(s.a)||!e.has(s.b))continue;let f=i.has(s.a),p=i.has(s.b);if(!f&&!p)continue;let m=!c||s.a===c||s.b===c,ee=`link ${ua(t,s)||s.relationship===`tree`?`tree`:s.relationship} ${m?``:`dim`} ${c&&m?`focus`:``}`,te=Sa(s.lqi),ne=Ca(s.lqi);if(f&&p){let e=Z(this._vp,i.get(s.a).pt),n=Z(this._vp,i.get(s.b).pt),[r,a]=t.uplink.get(s.a)===s.b?[e,n]:t.uplink.get(s.b)===s.a||s.parent===s.a?[n,e]:[e,n];if(l.push(b`<line class=${ee} x1=${r.x} y1=${r.y} x2=${a.x} y2=${a.y}
          stroke=${te} stroke-width=${ne}></line>`),this.layers.labels&&s.lqi!==null&&(c?m:this._vp.scale>30)){let t=(e.x+n.x)/2,r=(e.y+n.y)/2;l.push(b`<g class="lqi-tag ${m?``:`dim`}" transform="translate(${t} ${r})">
            <rect x="-14" y="-9" width="28" height="18" rx="9" fill=${te}></rect>
            <text text-anchor="middle" dy="4">${s.lqi}</text></g>`)}}else{let e=i.get(f?s.a:s.b),t=f?d:n,r=o(e.floorId),c=o(t.floorId),l=c.floor,p=Z(this._vp,e.pt),re={x:e.pt.x-a.x,y:e.pt.y-a.y},ie={x:t.x+(c.building?.x??0),y:t.y+(c.building?.y??0)},h=ie.x-re.x,ae=ie.y-re.y;Math.hypot(h,ae)<.3&&(h=.7,ae=-.7);let oe=52/Math.hypot(h,ae),g=p.x+h*oe,se=p.y+ae*oe,ce=c.building?.id===r.building?.id,le=r.floor?.level??0,ue=l?l.level===le?``:`${l.level>le?`↑`:`↓`}${l.level}`:`?`,de=ce?ue:`${(c.building?.name??`?`).slice(0,10)}${ue?` ${ue}`:``}`,_=Math.max(24,de.length*6.5+10);u.push(b`<g class="stub ${m?``:`dim`}">
          <line class=${ee} x1=${p.x} y1=${p.y} x2=${g} y2=${se} stroke=${te} stroke-width=${ne}></line>
          <g transform="translate(${g} ${se})">
            <rect x=${-_/2} y="-9" width=${_} height="18" rx="5"
              style=${!ce&&c.building?`stroke:${c.building.color}`:``}></rect>
            <text text-anchor="middle" dy="4">${de}</text>
          </g></g>`)}}return b`<g class="links">${l}${u}</g>`}selectedDevice(){let e=this.selection.find(e=>e.startsWith(z));return e?e.slice(z.length):null}renderDevices(e){let t=[...this.viewPositions()].map(([e,t])=>[e,t.pt]),n={Coordinator:3,Router:2,EndDevice:1,Unknown:0};t.sort(([t],[r])=>n[e.get(t)?.type??`Unknown`]-n[e.get(r)?.type??`Unknown`]);let r=this.rf?.deviceRssi??{},i=ha(this.network),a=(this.network?.links.length??0)>0,o=this.layers.labels&&this._vp.scale>=26;return b`<g class="devices">${T(t,([e])=>e,([t,n])=>{let s=e.get(t),c=Z(this._vp,n),l=s?.type??`Unknown`,u=xa(s,r[t]),d=this.selection.includes(z+t),f=this._hoverDevice===t||this.highlight===t,p=s?.battery!==null&&s?.battery!==void 0&&s.battery<=15,m=!!s&&l!==`Coordinator`&&i.uplink.get(t)===null;return b`<g class="device ${l} ${u} ${d?`selected`:``} ${f?`hover`:``} ${s?``:`missing`} ${m?`nolink`:``}"
            transform="translate(${c.x} ${c.y})">
          ${this.highlight===t?b`<circle class="pulse" r=${ss}></circle>`:S}
          ${d?b`<circle class="sel-ring" r=${20}></circle>`:S}
          <circle class="body" r=${ss} stroke=${ba[u]}></circle>
          <g transform="translate(-10 -10)" fill=${va[l]}>
            <path transform="scale(0.8333)" d=${ya[l]}></path>
          </g>
          ${p?b`<g class="badge" transform="translate(9 -17)"><circle r="8"></circle>
                <path transform="translate(-6 -6) scale(0.5)" d=${jt}></path></g>`:S}
          ${m&&a?b`<g class="badge nolink-badge" transform="translate(-10 -17)"><title>${this.t(`detail.no_link_data`)}</title><circle r="8"></circle>
                <path transform="translate(-6 -6) scale(0.5)" d=${nn}></path></g>`:S}
          ${o||d||f?b`<text class="dev-label" text-anchor="middle" y=${30}>${s?.name??t}</text>`:S}
        </g>`})}</g>`}renderSuggestions(){let e=new Set(this.viewLayers().map(e=>e.floor.id)),t=this.siteShift();return(this.rf?.suggestions??[]).filter(t=>e.has(t.floorId)).map((e,n)=>{let r=Z(this._vp,{x:e.pos.x+t.x,y:e.pos.y+t.y});return b`<g class="suggestion" transform="translate(${r.x} ${r.y})">
        <circle class="halo" r="22"></circle>
        <circle class="core" r="14"></circle>
        <path transform="translate(-9 -9) scale(0.75)" d=${hn}></path>
        <text class="sugg-label" text-anchor="middle" y="36">${n+1}. +${Math.round(e.gainArea)} m²</text>
      </g>`})}renderFootprints(){return this.site?this.footprints().map(({building:e,box:t,hasLevel:n})=>{let r=Z(this._vp,{x:t.minX,y:t.minY}),i=Z(this._vp,{x:t.maxX,y:t.maxY}),a=e.name.length*7.2+28,o=this.buildingDrag?.id===e.id&&this.buildingDrag.moved;return b`<g class="footprint ${n?``:`empty`} ${o?`dragging`:``} ${this.editable?`movable`:``}"
          style="--b:${e.color}">
        <rect class="fp-box" x=${r.x} y=${r.y} width=${i.x-r.x} height=${i.y-r.y} rx="10"></rect>
        <g class="fp-label" transform="translate(${r.x} ${r.y-26})">
          <rect width=${a} height="22" rx="11"></rect>
          <circle cx="12" cy="11" r="4"></circle>
          <text x="22" y="15">${e.name}</text>
        </g>
      </g>`}):S}renderGhost(e){if(!this._ghost)return S;let t=this.placing,n=t&&e.get(t)?.type||`Router`,r=Z(this._vp,this._ghost);return b`<g class="device ghost" transform="translate(${r.x} ${r.y})">
      <circle class="body" r=${ss}></circle>
      <g transform="translate(-10 -10)" fill=${va[n]}><path transform="scale(0.8333)" d=${ya[n]}></path></g>
    </g>`}renderScaleBar(){let e=90/this._vp.scale,t=[.1,.2,.25,.5,1,2,5,10,20,50].find(t=>t>=e)??50;return y`<span class="bar" style="width:${t*this._vp.scale}px"></span><span>${t<1?`${t*100} cm`:`${t} m`}</span>`}static{this.styles=[Ja,o`
      :host {
        display: block;
        position: relative;
        overflow: hidden;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .wrap {
        position: absolute;
        inset: 0;
        outline: none;
        background:
          radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--zfp-surface) 92%, var(--zfp-accent)), var(--zfp-surface) 70%);
      }
      .probe {
        position: absolute;
        visibility: hidden;
        color: var(--zfp-text);
      }
      canvas,
      svg.layer {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }
      svg.layer {
        overflow: visible;
      }
      .bg {
        image-rendering: auto;
      }
      .bg.editing {
        outline: 2px dashed var(--zfp-accent);
      }
      .door-handle {
        fill: var(--zfp-surface);
        stroke: var(--zfp-accent);
        stroke-width: 1.5px;
        cursor: grab;
      }
      .door-hover {
        fill: var(--zfp-accent, #fff);
        opacity: 0.6;
        pointer-events: none;
      }
      .crop-dim {
        fill: rgba(0, 0, 0, 0.45);
        pointer-events: none;
      }
      .crop-rect {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-width: 1.5px;
        pointer-events: none;
      }
      .crop-handle {
        fill: var(--zfp-surface);
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        pointer-events: none;
      }
      .fp-box {
        fill: color-mix(in srgb, var(--b) 4%, transparent);
        stroke: var(--b);
        stroke-width: 1.5px;
        stroke-dasharray: 6 5;
        opacity: 0.8;
      }
      .footprint.movable .fp-box {
        cursor: move;
      }
      .footprint.dragging .fp-box {
        fill: color-mix(in srgb, var(--b) 12%, transparent);
        stroke-dasharray: none;
      }
      .footprint.empty .fp-box {
        opacity: 0.4;
      }
      .fp-label {
        cursor: pointer;
      }
      .fp-label rect {
        fill: var(--zfp-surface);
        stroke: var(--b);
        stroke-width: 1.5px;
      }
      .fp-label circle {
        fill: var(--b);
      }
      .fp-label text {
        font-size: 12px;
        font-weight: 600;
        fill: var(--zfp-text);
      }
      .footprint.empty .fp-label {
        opacity: 0.6;
      }
      .room {
        fill: color-mix(in srgb, var(--zfp-text) 4%, transparent);
        stroke: color-mix(in srgb, var(--zfp-text) 18%, transparent);
        stroke-width: 1px;
        vector-effect: non-scaling-stroke;
        stroke-dasharray: 4 3;
        transition: fill 0.15s;
      }
      .room.selected {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-dasharray: none;
      }
      .item {
        color: var(--zfp-text);
      }
      .item-body {
        fill: color-mix(in srgb, var(--zfp-surface) 85%, transparent);
        stroke: currentColor;
        stroke-opacity: 0.55;
        vector-effect: non-scaling-stroke;
        stroke-width: 1.25;
      }
      .item.selected .item-body {
        stroke: var(--zfp-accent);
        stroke-opacity: 1;
        stroke-width: 2;
      }
      .item-icon {
        opacity: 0.6;
        pointer-events: none;
      }
      .item-name {
        fill: currentColor;
        opacity: 0.75;
        pointer-events: none;
      }
      .text-label text {
        fill: var(--zfp-text);
        stroke: var(--zfp-surface);
        stroke-linejoin: round;
        paint-order: stroke;
        font-weight: 500;
        pointer-events: none;
      }
      .text-label-sel {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-width: 1.5;
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }
      .text-ghost {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-dasharray: 4 3;
        pointer-events: none;
      }
      .item-ghost {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-dasharray: 4 3;
        pointer-events: none;
      }
      .ghost-floor {
        pointer-events: none;
      }
      .ghost-room,
      .ghost-wall {
        fill: none;
        stroke: var(--zfp-text);
        stroke-opacity: 0.35;
        stroke-dasharray: 5 4;
        vector-effect: non-scaling-stroke;
      }
      .ghost-room {
        stroke-width: 1px;
      }
      .ghost-wall {
        stroke-width: 2px;
      }
      .roof {
        pointer-events: none;
      }
      .roof-ridge {
        stroke: var(--zfp-warning);
      }
      .roof-eave {
        stroke: var(--zfp-warning);
        stroke-opacity: 0.5;
      }
      .roof-arrow {
        stroke: var(--zfp-warning);
        stroke-opacity: 0.8;
      }
      .roof-arrowhead {
        fill: var(--zfp-warning);
      }
      .roof-h {
        fill: var(--zfp-warning);
        font-weight: 600;
      }
      .skylight {
        fill: color-mix(in srgb, #7cc4e4 35%, transparent);
        stroke: #4f8fb3;
        vector-effect: non-scaling-stroke;
        stroke-width: 1.25;
      }
      .wall {
        stroke-linejoin: miter;
      }
      .wall-body.half {
        opacity: 0.55;
      }
      .wall-half-axis {
        fill: none;
        stroke: var(--zfp-text);
        stroke-opacity: 0.6;
        stroke-width: 1px;
        stroke-dasharray: 5 4;
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }
      .wall-sel {
        stroke: var(--zfp-accent);
        stroke-linecap: round;
        opacity: 0.55;
      }
      .wall-glass {
        stroke: color-mix(in srgb, white 85%, transparent);
        stroke-linecap: butt;
      }
      .door-frame {
        stroke-linecap: butt;
        opacity: 0.6;
      }
      .door-panel {
        stroke: var(--zfp-text);
        stroke-opacity: 0.7;
        stroke-width: 1.5px;
        vector-effect: non-scaling-stroke;
      }
      .door-swing {
        fill: none;
        stroke: var(--zfp-text);
        stroke-opacity: 0.4;
        stroke-width: 1px;
        stroke-dasharray: 3 3;
        vector-effect: non-scaling-stroke;
      }
      .wall-core {
        stroke: rgba(0, 0, 0, 0.35);
      }
      .room-label text {
        font-size: 12px;
        font-weight: 600;
        fill: var(--zfp-text-2);
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
      }
      .room-label .area {
        font-size: 10.5px;
        font-weight: 500;
        fill: var(--zfp-text-3);
      }
      .measurements {
        pointer-events: none;
      }
      .wall-dim text {
        font-size: 10.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text-2);
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
        stroke-linejoin: round;
      }
      .face-area {
        font-size: 10.5px;
        font-weight: 500;
        font-style: italic;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text-3);
        opacity: 0.75;
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
        stroke-linejoin: round;
      }
      .face-hover {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        stroke-dasharray: 6 4;
        pointer-events: none;
      }
      .handle {
        fill: var(--zfp-surface);
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        cursor: move;
      }
      .handle.curve {
        opacity: 0.85;
      }
      .handle.rotate {
        cursor: grab;
      }
      .rotate-stem {
        stroke: var(--zfp-accent);
        stroke-width: 1;
      }
      .handle.ridge {
        fill: var(--zfp-warning);
        stroke: var(--zfp-surface);
        cursor: grab;
      }
      .ridge-stem {
        stroke: var(--zfp-warning);
        stroke-width: 1;
      }
      .skylight-preview {
        fill: color-mix(in srgb, #7cc4e4 25%, transparent);
        stroke: #4f8fb3;
        stroke-dasharray: 4 3;
        pointer-events: none;
      }
      .link {
        stroke-linecap: round;
        opacity: 0.9;
        transition: opacity 0.2s;
      }
      .link.tree {
        stroke-dasharray: 10 6;
        animation: flow 1.6s linear infinite;
      }
      .link.sibling,
      .link.other {
        stroke-dasharray: 2 5;
        opacity: 0.55;
      }
      .link.dim,
      .lqi-tag.dim,
      .stub.dim {
        opacity: 0.12;
      }
      .link.focus {
        opacity: 1;
      }
      @keyframes flow {
        to {
          stroke-dashoffset: -32;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .link.tree {
          animation: none;
        }
        .device .pulse,
        .suggestion .halo {
          animation: none !important;
        }
      }
      .lqi-tag text {
        font-size: 10px;
        font-weight: 700;
        fill: #fff;
      }
      .stub rect {
        fill: var(--zfp-surface);
        stroke: var(--zfp-divider);
      }
      .stub text {
        font-size: 10px;
        font-weight: 700;
        fill: var(--zfp-text-2);
      }
      .device .body {
        fill: var(--zfp-surface);
        stroke-width: 3px;
        filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.25));
        transition: r 0.15s var(--zfp-ease);
      }
      .device.hover .body,
      .device.selected .body {
        r: 17px;
      }
      .device.offline {
        opacity: 0.75;
      }
      .device.missing .body {
        stroke-dasharray: 3 3;
      }
      .device .sel-ring {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-width: 2.5px;
      }
      .device .pulse {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-width: 3px;
        animation: pulse 1.2s ease-out infinite;
      }
      @keyframes pulse {
        from {
          r: 16px;
          opacity: 0.9;
        }
        to {
          r: 42px;
          opacity: 0;
        }
      }
      .device .badge circle {
        fill: var(--zfp-error);
      }
      .device .badge path {
        fill: #fff;
      }
      .device .nolink-badge circle {
        fill: var(--zfp-warning);
      }
      .device.nolink .body {
        stroke-dasharray: 5 3;
      }
      .dev-label {
        font-size: 11.5px;
        font-weight: 600;
        fill: var(--zfp-text);
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3.5px;
        stroke-linejoin: round;
        pointer-events: none;
      }
      .device.ghost {
        opacity: 0.7;
        pointer-events: none;
      }
      .device.ghost .body {
        stroke: var(--zfp-accent);
        stroke-dasharray: 4 3;
      }
      .suggestion .halo {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-dasharray: 4 4;
        animation: breathe 2.4s ease-in-out infinite;
      }
      @keyframes breathe {
        50% {
          r: 28px;
          opacity: 0.6;
        }
      }
      .suggestion .core {
        fill: var(--zfp-accent);
      }
      .suggestion path {
        fill: var(--zfp-on-accent);
      }
      .sugg-label {
        font-size: 11px;
        font-weight: 700;
        fill: var(--zfp-accent);
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
      }
      .rubber {
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        stroke-dasharray: 6 4;
      }
      .rubber.wall-preview {
        stroke-width: 4px;
        stroke-dasharray: none;
        opacity: 0.7;
      }
      .chain-pt {
        fill: var(--zfp-accent);
      }
      .snap {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-width: 2px;
      }
      .snap.grid {
        fill: var(--zfp-accent);
        stroke: none;
        opacity: 0.7;
      }
      .coord rect {
        fill: var(--zfp-surface);
        stroke: var(--zfp-divider);
        stroke-width: 1px;
        opacity: 0.92;
      }
      .coord text {
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text);
      }
      .room-preview {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        stroke-dasharray: 6 4;
      }
      .close-target {
        fill: none;
        stroke: var(--zfp-accent);
        stroke-width: 2px;
      }
      .marquee {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-width: 1px;
        stroke-dasharray: 4 3;
      }
      .dim rect {
        fill: var(--zfp-text);
        opacity: 0.85;
      }
      .dim text {
        fill: var(--zfp-surface);
        font-size: 11.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .scale-bar {
        position: absolute;
        left: 16px;
        bottom: 14px;
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        font-weight: 600;
        color: var(--zfp-text-2);
        pointer-events: none;
      }
      .scale-bar .bar {
        height: 6px;
        border: 2px solid var(--zfp-text-2);
        border-top: none;
        box-sizing: border-box;
      }
    `]}};customElements.get(`zfp-canvas`)||customElements.define(`zfp-canvas`,us);var Q=`zigbee_floorplan`,ds=4096,fs=class{constructor(e){this.hass=e,this.blobUrls=/* @__PURE__ */ new Map}info(){return this.hass().callWS({type:`${Q}/info`})}getProject(){return this.hass().callWS({type:`${Q}/project/get`})}async saveProject(e,t){return(await this.hass().callWS({type:`${Q}/project/save`,project:e,base_revision:t})).revision}subscribeNetwork(e){return this.hass().connection.subscribeMessage(t=>e(t.state),{type:`${Q}/network/subscribe`})}subscribeProject(e){return this.hass().connection.subscribeMessage(t=>e(t.revision,t.project),{type:`${Q}/project/subscribe`})}scan(){return this.hass().callWS({type:`${Q}/network/scan`})}deleteImage(e){return this.blobUrls.delete(e),this.hass().callWS({type:`${Q}/image/delete`,image_id:e})}async uploadImage(e,t){let n=new FormData;n.append(`file`,e,t);let r=await this.hass().fetchWithAuth(`/api/${Q}/images`,{method:`POST`,body:n});if(!r.ok){let e=`${r.status}`;try{e=(await r.json()).message??e}catch{}throw Error(e)}return(await r.json()).id}imageUrl(e){let t=this.blobUrls.get(e);return t||(t=this.hass().fetchWithAuth(`/api/${Q}/images/${e}`).then(async e=>{if(!e.ok)throw Error(`${e.status}`);return URL.createObjectURL(await e.blob())}),t.catch(()=>this.blobUrls.delete(e)),this.blobUrls.set(e,t)),t}};async function ps(e){let t=await createImageBitmap(e),{width:n,height:r}=t,i=Math.min(1,ds/Math.max(n,r)),a=[`image/png`,`image/jpeg`,`image/webp`].includes(e.type);if(i===1&&a)return t.close(),{blob:e,width:n,height:r,name:e.name};let o=Math.round(n*i),s=Math.round(r*i),c=document.createElement(`canvas`);c.width=o,c.height=s;let l=c.getContext(`2d`);return l.imageSmoothingQuality=`high`,l.drawImage(t,0,0,o,s),t.close(),{blob:await new Promise((e,t)=>c.toBlob(n=>n?e(n):t(/* @__PURE__ */ Error(`encode failed`)),`image/png`)),width:o,height:s,name:e.name.replace(/\.[^.]+$/,``)+`.png`}}var ms=class{constructor(e,t=200){this.current=e,this.limit=t,this.past=[],this.future=[]}get present(){return this.current}get canUndo(){return this.past.length>0}get canRedo(){return this.future.length>0}push(e){e!==this.current&&(this.past.push(this.current),this.past.length>this.limit&&this.past.shift(),this.current=e,this.future=[])}undo(){let e=this.past.pop();return e!==void 0&&(this.future.push(this.current),this.current=e),this.current}redo(){let e=this.future.pop();return e!==void 0&&(this.past.push(this.current),this.current=e),this.current}reset(e){this.current=e,this.past=[],this.future=[]}},hs={"app.title":`Zigbee Floorplan`,"mode.view":`View`,"mode.edit":`Edit`,"tool.select":`Select`,"tool.wall":`Walls`,"tool.room":`Rooms`,"tool.door":`Doors`,"tool.item":`Furniture`,"tool.calibrate":`Scale image`,"tool.measure":`Measure`,"tool.pan":`Pan`,"tool.text":`Text`,"hint.select":`Click to select · drag to move · Delete removes · Shift+click adds to selection · drag the ◆ on an edge to curve it · drag the ○ above the selection to rotate it (Shift = free)`,"hint.wall":`Click to add points · double-click, Enter or Esc to finish · hold Shift to disable snapping`,"hint.room":`Click each corner · click the first point (or Enter) to close the room · double-click inside walls to make a room from them`,"hint.door":`Click a wall to add a door · in Select, drag it along the wall or double-click it to flip its side`,"hint.item":`Pick a piece below, then click the plan to place it · Shift disables grid snap`,"hint.text":`Click the plan to place a text, then type it in Details · Shift disables grid snap`,"hint.skylight":`Drag a rectangle inside the selected room to add a skylight · Esc cancels`,"item.chair":`Chair`,"item.table":`Table`,"item.sofa":`Sofa`,"item.bed":`Bed`,"item.firepit":`Fire pit`,"item.generic":`Item`,"text.default":`Text`,"hint.calibrate":`Draw a line over a distance you know on the background image`,"hint.measure":`Click two points to measure`,"hint.crop":`Drag the handles to crop the image · Enter applies · Esc resets`,"hint.pan":`Drag to move around · scroll or pinch to zoom`,"hint.place":`Click on the plan to place {name} · Esc to cancel`,"hint.switch_to_edit":`Switch to Edit (top right) to place or move devices and walls.`,"action.undo":`Undo`,"action.redo":`Redo`,"action.fit":`Fit to view`,"action.zoom_in":`Zoom in`,"action.zoom_out":`Zoom out`,"action.scan":`Scan network`,"action.scanning":`Scanning…`,"action.export":`Export plan (JSON)`,"action.import":`Import plan (JSON)`,"action.delete":`Delete`,"action.duplicate":`Duplicate`,"action.cancel":`Cancel`,"action.ok":`OK`,"action.add_floor":`Add floor`,"action.remove":`Remove`,"action.place":`Place`,"action.unplace":`Remove from plan`,"action.open_in_ha":`Open device`,"action.upload_image":`Upload image`,"action.replace_image":`Replace`,"action.calibrate_image":`Set scale`,"action.crop_image":`Crop image`,"action.close":`Close`,"action.more":`More`,"action.menu":`Menu`,"action.locate":`Locate`,"action.reload":`Reload`,"save.saved":`Saved`,"save.saving":`Saving…`,"save.dirty":`Unsaved`,"save.error":`Save failed`,"save.conflict":`Reloaded`,"save.readonly":`View only`,"layers.title":`Layers`,"layers.heatmap":`Coverage`,"layers.links":`Links`,"layers.labels":`Labels`,"layers.background":`Image`,"layers.ghost_floor":`Alignment overlay`,"layers.roof":`Roofs`,"layers.devices":`Devices`,"layers.measurements":`Measurements`,"snap.grid":`Grid`,"snap.objects":`Objects`,"snap.grid_title":`Snap to the grid · hold Shift to ignore all snapping`,"snap.objects_title":`Snap to wall ends, room corners and walls`,"snap.grid_size":`Grid size`,"roof.title":`Ceiling / roof`,"roof.shape":`Shape`,"roof.shape_none":`Same as floor`,"roof.shape_flat":`Flat`,"roof.shape_shed":`Single slope`,"roof.shape_gable":`Gable (two slopes)`,"roof.low":`Low height (m)`,"roof.high":`High height (m)`,"roof.angle":`Ridge direction (°)`,"roof.skylights":`Skylights`,"roof.skylight":`Skylight`,"roof.add_skylight":`Draw skylight`,"layers.suggestions":`Suggestions`,"links.tree":`Routes`,"links.all":`All neighbors`,"floor.default_name":`Floor {n}`,"floor.ground":`Ground floor`,"floor.name":`Name`,"floor.level":`Level`,"floor.elevation":`Elevation (m)`,"floor.height":`Ceiling height (m)`,"floor.slab":`Floor slab`,"floor.background":`Background image`,"floor.ghost":`Alignment overlay`,"floor.ghost_hint":`Show another floor as a reference`,"floor.ghost_none":`None`,"floor.opacity":`Opacity`,"floor.visible":`Show image`,"floor.no_background":`Trace over a photo or blueprint of your floor plan.`,"floor.scale_hint":`Use “Set scale” and draw over a known length so walls match real meters.`,"floor.delete_confirm":`Delete “{name}”? Walls, rooms and device positions on this floor will be removed.`,"floor.settings":`Floor`,"tab.inspector":`Details`,"tab.devices":`Devices`,"tab.coverage":`Coverage`,"tab.floor":`Floor`,"inspector.empty":`Select a wall, room or device on the plan to edit it.`,"inspector.walls":`{n} walls`,"inspector.wall":`Wall`,"inspector.room":`Room`,"inspector.material":`Material`,"inspector.thickness":`Thickness (m)`,"inspector.wall_height":`Height (m)`,"inspector.wall_full":`full`,"inspector.length":`Length`,"inspector.length_m":`Length (m)`,"inspector.openings":`Doors`,"inspector.width":`Width (m)`,"inspector.hinge":`Hinge`,"inspector.hinge_left":`Left`,"inspector.hinge_right":`Right`,"inspector.hinge_none":`No leaf`,"inspector.flip_side":`Flip side`,"inspector.flip_side_hint":`Open to the other side of the wall (or double-click the door's handle in Select)`,"inspector.room_name":`Room name`,"inspector.item_name":`Name`,"inspector.depth":`Depth (m)`,"inspector.rotation":`Rotation (°)`,"inspector.text_label":`Text label`,"inspector.text":`Text`,"inspector.text_size":`Text height (m)`,"inspector.area":`Area`,"inspector.height":`Height above floor (m)`,"inspector.tx":`Transmit power (dBm)`,"inspector.tx_default":`Default ({value} dBm)`,"inspector.attenuation":`{db} dB per wall`,"inspector.selection":`Selection`,"inspector.rotate_ccw":`Rotate 90° counter-clockwise`,"inspector.rotate_cw":`Rotate 90° clockwise`,"devices.search":`Search devices`,"devices.placed":`On this plan`,"devices.other_floor":`On other floors`,"devices.unplaced":`Not placed`,"devices.missing":`No longer in network`,"devices.none":`No Zigbee devices reported yet.`,"devices.drag_hint":`Drag a device onto the plan, or tap Place.`,"devices.offline":`Offline`,"devices.all_placed":`All devices are placed.`,"type.Coordinator":`Coordinator`,"type.Router":`Router`,"type.EndDevice":`End device`,"type.Unknown":`Unknown`,"coverage.calibration":`Calibration`,"coverage.calibrated":`Fitted to {n} real link measurements`,"coverage.not_calibrated":`Place devices and scan the network: at least 3 real link measurements are needed to calibrate.`,"coverage.auto_calibrate":`Calibrate with real link quality`,"coverage.exponent":`Path-loss exponent`,"coverage.offset":`Offset`,"coverage.rmse":`Fit error`,"coverage.legend":`Signal`,"coverage.suggestions":`Router suggestions`,"coverage.suggestion":`Add a router here`,"coverage.gain":`+{area} m² good coverage`,"coverage.fixes":`Improves {n} devices`,"coverage.no_suggestions":`Coverage looks good — no extra routers needed on this floor.`,"coverage.weak_devices":`Weak devices`,"coverage.weak_links":`Weak links`,"coverage.none_weak":`None 🎉`,"coverage.computing":`Computing coverage…`,"coverage.need_coordinator":`Place your coordinator or a router to see coverage.`,"coverage.estimated":`Estimated`,"band.excellent":`Excellent`,"band.good":`Good`,"band.fair":`Fair`,"band.weak":`Weak`,"band.none":`No signal`,"empty.title":`Map your Zigbee network`,"empty.body":`Draw your floors, mark wall materials and drop your devices to see real mesh links and estimated coverage.`,"empty.cta":`Create first floor`,"empty.readonly":`No floor plan yet. An administrator can create one.`,"banner.no_data":`No Zigbee2MQTT data on topic “{topic}”. Check the integration options.`,"banner.bridge_offline":`Zigbee2MQTT bridge is offline.`,"banner.readonly":`View only — an administrator can edit this plan.`,"banner.not_loaded":`Zigbee Floorplan integration is not loaded.`,"banner.update":`A new version of Zigbee Floorplan is installed.`,"banner.scan_hint":`Scan the network to draw real mesh links.`,"banner.unlinked":`{n} devices have no link data — scan the network to map how they connect.`,"banner.unlinked_one":`1 device has no link data — scan the network to map how it connects.`,"banner.dismiss":`Hide for this session`,"scan.never":`Never scanned`,"scan.last":`Scanned {time}`,"scan.failed":`Last scan failed`,"detail.model":`Model`,"detail.ieee":`IEEE`,"detail.power":`Power`,"detail.lqi":`Link quality`,"detail.estimated":`Estimated signal`,"detail.last_seen":`Last seen`,"detail.battery":`Battery`,"detail.neighbors":`Neighbors`,"detail.no_neighbors":`No neighbor data — scan the network.`,"detail.parent":`parent`,"detail.child":`child`,"detail.sibling":`neighbor`,"detail.not_placed":`Not on the plan`,"detail.no_link_data":`No link data for this device`,"detail.connects_via":`Connects via`,"detail.hops":`Hops to coordinator`,"detail.hops_value":`{n} hops`,"detail.hop_one":`1 hop (direct)`,"detail.children":`Connected through it`,"detail.child_count":`{n} devices`,"detail.is_coordinator":`Network coordinator`,"detail.no_link_hint":`This device is not in the last network scan. Scan the network to map how it connects.`,"detail.neighbor":`neighbor`,"detail.floor":`Floor`,"calibrate.prompt":`Real length of the line you drew (meters)`,"import.confirm":`Replace the current plan with the imported file? You can undo this.`,"import.error":`This file is not a valid floor plan export.`,"notice.conflict":`The plan was changed elsewhere — loaded the latest version.`,"notice.save_error":`Could not save: {message}`,"notice.scan_error":`Network scan failed: {message}`,"notice.remote_update":`Plan updated from another device.`,"notice.upload_error":`Image upload failed: {message}`,"notice.scan_started":`Scanning the mesh — this can take a minute.`,"material.drywall":`Drywall`,"material.wood":`Wood / door`,"material.glass":`Glass`,"material.glass_lowe":`Low-E glass`,"material.brick":`Brick`,"material.block":`Concrete block`,"material.concrete":`Concrete`,"material.reinforced":`Reinforced concrete`,"material.metal":`Metal`,"material.slab_wood":`Wood floor`,"material.slab_concrete":`Concrete slab`,"time.just_now":`just now`,"time.minutes":`{n} min ago`,"time.hours":`{n} h ago`,"time.days":`{n} d ago`,"card.no_plan":`No floor plan yet. Open Zigbee Floorplan in the sidebar to create one.`,"card.floor":`Floor`,"card.height":`Height (px)`,"card.layers":`Layers`,"card.show_tabs":`Show floor tabs`,"card.links":`Links`,"card.title":`Title`,"card.building":`Building`,"building.default_name":`Building {n}`,"building.add":`Add building`,"building.section":`Building`,"building.name":`Building name`,"building.color":`Color`,"building.position":`Position on the site (m)`,"building.delete":`Delete building`,"building.delete_confirm":`Delete “{name}” with all its floors, walls and device positions?`,"building.floors":`{n} floors`,"building.floor_one":`1 floor`,"site.all":`Whole site`,"site.level":`Level {n}`,"site.hide":`Hide on the site`,"site.show":`Show on the site`,"site.open":`Open`,"site.no_level":`No floor at this level`,"site.hint":`Show or hide buildings on the site and drag them on the plan to place them relative to each other.`,"hint.site":`Drag a building to move it · click its name to open it`,"tab.buildings":`Buildings`},gs={en:hs,es:{"mode.view":`Ver`,"mode.edit":`Editar`,"tool.select":`Seleccionar`,"tool.wall":`Paredes`,"tool.room":`Habitaciones`,"tool.door":`Puertas`,"tool.item":`Mobiliario`,"tool.calibrate":`Escalar imagen`,"tool.measure":`Medir`,"tool.pan":`Mover`,"tool.text":`Texto`,"hint.select":`Clic para seleccionar · arrastra para mover · Supr elimina · Shift+clic agrega a la selección · arrastra el ◆ de un borde para curvarlo · arrastra el ○ sobre la selección para girarla (Shift = libre)`,"hint.wall":`Clic para agregar puntos · doble clic, Enter o Esc para terminar · mantén Shift para desactivar el ajuste`,"hint.room":`Clic en cada esquina · clic en el primer punto (o Enter) para cerrar · doble clic dentro de un espacio cerrado por paredes para crear la habitación`,"hint.door":`Clic en una pared para agregar una puerta · en modo Selección, arrástrala sobre la pared o haz doble clic para invertir su lado`,"hint.item":`Elige una pieza y haz clic en el plano para ubicarla · Shift desactiva el ajuste a la cuadrícula`,"hint.text":`Haz clic en el plano para ubicar un texto y escríbelo en Detalles · Shift desactiva el ajuste a la cuadrícula`,"hint.skylight":`Arrastra un rectángulo dentro de la habitación seleccionada para agregar una claraboya · Esc cancela`,"item.chair":`Silla`,"item.table":`Mesa`,"item.sofa":`Sofá`,"item.bed":`Cama`,"item.firepit":`Fogata`,"item.generic":`Objeto`,"text.default":`Texto`,"hint.calibrate":`Dibuja una línea sobre una distancia conocida en la imagen de fondo`,"hint.measure":`Haz clic en dos puntos para medir`,"hint.crop":`Arrastra los tiradores para recortar la imagen · Enter aplica · Esc restablece`,"hint.pan":`Arrastra para moverte · rueda o pellizca para hacer zoom`,"hint.place":`Haz clic en el plano para ubicar {name} · Esc para cancelar`,"hint.switch_to_edit":`Cambia a Editar (arriba a la derecha) para colocar o mover dispositivos y paredes.`,"action.undo":`Deshacer`,"action.redo":`Rehacer`,"action.fit":`Ajustar a la vista`,"action.zoom_in":`Acercar`,"action.zoom_out":`Alejar`,"action.scan":`Escanear red`,"action.scanning":`Escaneando…`,"action.export":`Exportar plano (JSON)`,"action.import":`Importar plano (JSON)`,"action.delete":`Eliminar`,"action.duplicate":`Duplicar`,"action.cancel":`Cancelar`,"action.ok":`Aceptar`,"action.add_floor":`Agregar piso`,"action.remove":`Quitar`,"action.place":`Ubicar`,"action.unplace":`Quitar del plano`,"action.open_in_ha":`Abrir dispositivo`,"action.upload_image":`Subir imagen`,"action.replace_image":`Reemplazar`,"action.calibrate_image":`Fijar escala`,"action.crop_image":`Recortar imagen`,"action.close":`Cerrar`,"action.more":`Más`,"action.menu":`Menú`,"action.locate":`Localizar`,"action.reload":`Recargar`,"save.saved":`Guardado`,"save.saving":`Guardando…`,"save.dirty":`Sin guardar`,"save.error":`Error al guardar`,"save.conflict":`Recargado`,"save.readonly":`Solo lectura`,"layers.title":`Capas`,"layers.heatmap":`Cobertura`,"layers.links":`Enlaces`,"layers.labels":`Etiquetas`,"layers.background":`Imagen`,"layers.ghost_floor":`Superposición de alineación`,"layers.roof":`Techos`,"layers.devices":`Dispositivos`,"layers.measurements":`Medidas`,"snap.grid":`Grilla`,"snap.objects":`Objetos`,"snap.grid_title":`Ajustar a la grilla · Shift ignora todos los ajustes`,"snap.objects_title":`Ajustar a extremos de paredes, esquinas de habitaciones y paredes`,"snap.grid_size":`Tamaño de la grilla`,"roof.title":`Techo`,"roof.shape":`Forma`,"roof.shape_none":`Igual que el piso`,"roof.shape_flat":`Plano`,"roof.shape_shed":`Una caída`,"roof.shape_gable":`Dos aguas`,"roof.low":`Altura baja (m)`,"roof.high":`Altura alta (m)`,"roof.angle":`Dirección de la cumbrera (°)`,"roof.skylights":`Claraboyas`,"roof.skylight":`Claraboya`,"roof.add_skylight":`Dibujar claraboya`,"layers.suggestions":`Sugerencias`,"links.tree":`Rutas`,"links.all":`Todos los vecinos`,"floor.default_name":`Piso {n}`,"floor.ground":`Planta baja`,"floor.name":`Nombre`,"floor.level":`Nivel`,"floor.elevation":`Elevación (m)`,"floor.height":`Altura del techo (m)`,"floor.slab":`Losa del piso`,"floor.background":`Imagen de fondo`,"floor.ghost":`Superposición de alineación`,"floor.ghost_hint":`Mostrar otra planta como referencia`,"floor.ghost_none":`Ninguna`,"floor.opacity":`Opacidad`,"floor.visible":`Mostrar imagen`,"floor.no_background":`Calca sobre una foto o plano de tu casa.`,"floor.scale_hint":`Usa “Fijar escala” y dibuja sobre una longitud conocida para que las paredes coincidan con metros reales.`,"floor.delete_confirm":`¿Eliminar “{name}”? Se borrarán paredes, habitaciones y posiciones de dispositivos de este piso.`,"floor.settings":`Piso`,"tab.inspector":`Detalles`,"tab.devices":`Dispositivos`,"tab.coverage":`Cobertura`,"tab.floor":`Piso`,"inspector.empty":`Selecciona una pared, habitación o dispositivo en el plano para editarlo.`,"inspector.walls":`{n} paredes`,"inspector.wall":`Pared`,"inspector.room":`Habitación`,"inspector.material":`Material`,"inspector.thickness":`Grosor (m)`,"inspector.wall_height":`Altura (m)`,"inspector.wall_full":`completa`,"inspector.length":`Longitud`,"inspector.length_m":`Largo (m)`,"inspector.openings":`Puertas`,"inspector.width":`Ancho (m)`,"inspector.hinge":`Bisagra`,"inspector.hinge_left":`Izquierda`,"inspector.hinge_right":`Derecha`,"inspector.hinge_none":`Sin hoja`,"inspector.flip_side":`Invertir lado`,"inspector.flip_side_hint":`Abrir hacia el otro lado de la pared (o doble clic en el punto de la puerta en modo Selección)`,"inspector.room_name":`Nombre`,"inspector.item_name":`Nombre`,"inspector.depth":`Profundidad (m)`,"inspector.rotation":`Rotación (°)`,"inspector.text_label":`Etiqueta de texto`,"inspector.text":`Texto`,"inspector.text_size":`Alto del texto (m)`,"inspector.area":`Área`,"inspector.height":`Altura sobre el piso (m)`,"inspector.tx":`Potencia de transmisión (dBm)`,"inspector.tx_default":`Predeterminada ({value} dBm)`,"inspector.attenuation":`{db} dB por pared`,"inspector.selection":`Selección`,"inspector.rotate_ccw":`Girar 90° a la izquierda`,"inspector.rotate_cw":`Girar 90° a la derecha`,"devices.search":`Buscar dispositivos`,"devices.placed":`En este plano`,"devices.other_floor":`En otros pisos`,"devices.unplaced":`Sin ubicar`,"devices.missing":`Ya no están en la red`,"devices.none":`Aún no hay dispositivos Zigbee reportados.`,"devices.drag_hint":`Arrastra un dispositivo al plano o toca Ubicar.`,"devices.offline":`Desconectado`,"devices.all_placed":`Todos los dispositivos están ubicados.`,"type.Coordinator":`Coordinador`,"type.Router":`Router`,"type.EndDevice":`Dispositivo final`,"type.Unknown":`Desconocido`,"coverage.calibration":`Calibración`,"coverage.calibrated":`Ajustado con {n} mediciones reales de enlaces`,"coverage.not_calibrated":`Ubica dispositivos y escanea la red: se necesitan al menos 3 mediciones reales para calibrar.`,"coverage.auto_calibrate":`Calibrar con la calidad real de los enlaces`,"coverage.exponent":`Exponente de pérdida`,"coverage.offset":`Ajuste`,"coverage.rmse":`Error de ajuste`,"coverage.legend":`Señal`,"coverage.suggestions":`Sugerencias de routers`,"coverage.suggestion":`Agrega un router aquí`,"coverage.gain":`+{area} m² con buena cobertura`,"coverage.fixes":`Mejora {n} dispositivos`,"coverage.no_suggestions":`La cobertura se ve bien: no hacen falta routers extra en este piso.`,"coverage.weak_devices":`Dispositivos débiles`,"coverage.weak_links":`Enlaces débiles`,"coverage.none_weak":`Ninguno 🎉`,"coverage.computing":`Calculando cobertura…`,"coverage.need_coordinator":`Ubica el coordinador o un router para ver la cobertura.`,"coverage.estimated":`Estimado`,"band.excellent":`Excelente`,"band.good":`Buena`,"band.fair":`Regular`,"band.weak":`Débil`,"band.none":`Sin señal`,"empty.title":`Visualiza tu red Zigbee`,"empty.body":`Dibuja tus pisos, define los materiales de las paredes y coloca tus dispositivos para ver los enlaces reales y la cobertura estimada.`,"empty.cta":`Crear el primer piso`,"empty.readonly":`Aún no hay plano. Un administrador puede crearlo.`,"banner.no_data":`No hay datos de Zigbee2MQTT en el topic “{topic}”. Revisa las opciones de la integración.`,"banner.bridge_offline":`El bridge de Zigbee2MQTT está desconectado.`,"banner.readonly":`Solo lectura: un administrador puede editar este plano.`,"banner.not_loaded":`La integración Zigbee Floorplan no está cargada.`,"banner.update":`Hay una nueva versión de Zigbee Floorplan instalada.`,"banner.scan_hint":`Escanea la red para dibujar los enlaces reales.`,"banner.unlinked":`{n} dispositivos no tienen datos de enlace — escanea la red para mapear cómo se conectan.`,"banner.unlinked_one":`1 dispositivo no tiene datos de enlace — escanea la red para mapear cómo se conecta.`,"banner.dismiss":`Ocultar durante esta sesión`,"scan.never":`Nunca escaneada`,"scan.last":`Escaneada {time}`,"scan.failed":`Falló el último escaneo`,"detail.model":`Modelo`,"detail.power":`Alimentación`,"detail.lqi":`Calidad de enlace`,"detail.estimated":`Señal estimada`,"detail.last_seen":`Visto por última vez`,"detail.battery":`Batería`,"detail.neighbors":`Vecinos`,"detail.no_neighbors":`Sin datos de vecinos: escanea la red.`,"detail.parent":`padre`,"detail.child":`hijo`,"detail.sibling":`vecino`,"detail.not_placed":`No está en el plano`,"detail.no_link_data":`Sin datos de enlace para este dispositivo`,"detail.connects_via":`Se conecta por`,"detail.hops":`Saltos al coordinador`,"detail.hops_value":`{n} saltos`,"detail.hop_one":`1 salto (directo)`,"detail.children":`Conectados a través de él`,"detail.child_count":`{n} dispositivos`,"detail.is_coordinator":`Coordinador de la red`,"detail.no_link_hint":`Este dispositivo no aparece en el último escaneo de la red. Escanea la red para mapear cómo se conecta.`,"detail.neighbor":`vecino`,"detail.floor":`Piso`,"calibrate.prompt":`Longitud real de la línea dibujada (metros)`,"import.confirm":`¿Reemplazar el plano actual con el archivo importado? Puedes deshacerlo.`,"import.error":`Este archivo no es una exportación válida de plano.`,"notice.conflict":`El plano cambió en otro lugar: se cargó la última versión.`,"notice.save_error":`No se pudo guardar: {message}`,"notice.scan_error":`Falló el escaneo de la red: {message}`,"notice.remote_update":`Plano actualizado desde otro dispositivo.`,"notice.upload_error":`Falló la subida de la imagen: {message}`,"notice.scan_started":`Escaneando la red: puede tardar un minuto.`,"material.drywall":`Tablaroca / drywall`,"material.wood":`Madera / puerta`,"material.glass":`Vidrio`,"material.glass_lowe":`Vidrio Low-E`,"material.brick":`Ladrillo`,"material.block":`Bloque de concreto`,"material.concrete":`Concreto`,"material.reinforced":`Concreto armado`,"material.metal":`Metal`,"material.slab_wood":`Piso de madera`,"material.slab_concrete":`Losa de concreto`,"time.just_now":`justo ahora`,"time.minutes":`hace {n} min`,"time.hours":`hace {n} h`,"time.days":`hace {n} d`,"card.no_plan":`Aún no hay plano. Abre Zigbee Floorplan en la barra lateral para crearlo.`,"card.floor":`Piso`,"card.height":`Altura (px)`,"card.layers":`Capas`,"card.show_tabs":`Mostrar pestañas de pisos`,"card.links":`Enlaces`,"card.title":`Título`,"card.building":`Edificio`,"building.default_name":`Edificio {n}`,"building.add":`Agregar edificio`,"building.section":`Edificio`,"building.name":`Nombre del edificio`,"building.color":`Color`,"building.position":`Posición en el sitio (m)`,"building.delete":`Eliminar edificio`,"building.delete_confirm":`¿Eliminar “{name}” con todos sus pisos, paredes y posiciones de dispositivos?`,"building.floors":`{n} pisos`,"building.floor_one":`1 piso`,"site.all":`Todo el sitio`,"site.level":`Nivel {n}`,"site.hide":`Ocultar en el sitio`,"site.show":`Mostrar en el sitio`,"site.open":`Abrir`,"site.no_level":`Sin piso en este nivel`,"site.hint":`Muestra u oculta edificios en el sitio y arrástralos en el plano para ubicarlos entre sí.`,"hint.site":`Arrastra un edificio para moverlo · clic en su nombre para abrirlo`,"tab.buildings":`Edificios`}};function _s(e){let t=gs[(e??`en`).toLowerCase().split(`-`)[0]]??hs;return(e,n)=>{let r=t[e]??hs[e]??e;if(n)for(let[e,t]of Object.entries(n))r=r.replaceAll(`{${e}}`,String(t));return r}}function vs(e,t,n=Date.now()){if(!t)return null;let r=Date.parse(t);if(Number.isNaN(r))return null;let i=Math.round((n-r)/6e4);if(i<1)return e(`time.just_now`);if(i<60)return e(`time.minutes`,{n:i});let a=Math.round(i/60);return a<48?e(`time.hours`,{n:a}):e(`time.days`,{n:Math.round(a/24)})}var ys=e=>!!e&&typeof e==`object`&&typeof e.code==`string`,bs=5e3,xs=class e{static{this.instances=/* @__PURE__ */ new WeakMap}static for(t){let n=this.instances.get(t.connection);if(!n){let r=t,i=new fs(()=>r);n=new e(i),n.hassSetter=e=>r=e,this.instances.set(t.connection,n)}return n.setHass(t),n}constructor(e,t=800){this.api=e,this.saveDelayMs=t,this.ready=!1,this.loadError=null,this.network=null,this.info=null,this.revision=0,this.saveState=`idle`,this.hassSetter=()=>{},this.history=new ms(Rr()),this.listeners=/* @__PURE__ */ new Set,this.noticeListeners=/* @__PURE__ */ new Set,this.unsubs=[],this.connecting=null,this.saving=null,this.persisted=null}setHass(e){this.hassSetter(e),this.defaultBuildingName=_s(e.locale?.language??e.language)(`building.default_name`,{n:1})}get project(){return this.history.present}get canUndo(){return this.history.canUndo}get canRedo(){return this.history.canRedo}get canEdit(){return!!this.info?.is_admin&&this.ready}get dirty(){return this.persisted!==this.project}attach(e){return clearTimeout(this.detachTimer),this.listeners.add(e),this.connecting||=this.connect(),()=>{this.listeners.delete(e),this.listeners.size||(this.detachTimer=setTimeout(()=>this.disconnect(),bs))}}onNotice(e){return this.noticeListeners.add(e),()=>this.noticeListeners.delete(e)}emit(){for(let e of[...this.listeners])e()}notice(e){for(let t of[...this.noticeListeners])t(e)}async connect(){try{this.info=await this.api.info();let e=await this.api.getProject();this.adopt(e.revision,e.project),this.unsubs.push(await this.api.subscribeNetwork(e=>{this.network=e,this.emit()}),await this.api.subscribeProject((e,t)=>this.onRemoteProject(e,t))),this.ready=!0,this.loadError=null}catch(e){this.loadError=ys(e)?e.message:String(e),this.connecting=null}this.emit()}async refreshInfo(){try{this.info=await this.api.info(),this.emit()}catch{}}disconnect(){let e=this.unsubs;this.unsubs=[],this.connecting=null,this.ready=!1;for(let t of e)t().catch(()=>void 0)}adopt(e,t){let n=aa(t,{defaultBuildingName:this.defaultBuildingName});this.revision=e,this.history.reset(n),this.persisted=n,this.saveState=`idle`}onRemoteProject(e,t){e<=this.revision||this.dirty||this.saving||(this.adopt(e,t),this.notice({kind:`remote_update`}),this.emit())}apply(e){if(!this.canEdit)return;let t=e(this.project);t!==this.project&&(this.history.push(t),this.markDirty())}undo(){this.canEdit&&this.history.canUndo&&(this.history.undo(),this.markDirty())}redo(){this.canEdit&&this.history.canRedo&&(this.history.redo(),this.markDirty())}replace(e){this.apply(()=>aa(e,{defaultBuildingName:this.defaultBuildingName}))}markDirty(){this.saveState=this.dirty?`dirty`:`saved`,clearTimeout(this.saveTimer),this.dirty&&(this.saveTimer=setTimeout(()=>void this.flush(),this.saveDelayMs)),this.emit()}async flush(){if(clearTimeout(this.saveTimer),this.saving)return await this.saving,this.dirty?this.flush():void 0;if(!this.dirty)return;let e=this.project;this.saveState=`saving`,this.emit(),this.saving=(async()=>{try{this.revision=await this.api.saveProject(e,this.revision),this.persisted=e,this.saveState=this.dirty?`dirty`:`saved`}catch(e){if(ys(e)&&e.code===`revision_conflict`){this.saveState=`conflict`;let e=await this.api.getProject();this.adopt(e.revision,e.project),this.notice({kind:`conflict`})}else this.saveState=`error`,this.notice({kind:`save_error`,message:ys(e)?e.message:String(e)})}finally{this.saving=null,this.emit()}})(),await this.saving,this.dirty&&this.saveState===`dirty`&&(this.saveTimer=setTimeout(()=>void this.flush(),this.saveDelayMs))}async scan(){try{await this.api.scan()}catch(e){this.notice({kind:`scan_error`,message:ys(e)?e.message:String(e)})}}},Ss="const e=1e-9,t=(e,t)=>Math.hypot(e.x-t.x,e.y-t.y),n=(e,t,n)=>({x:e.x+(t.x-e.x)*n,y:e.y+(t.y-e.y)*n}),r=(e,t,n)=>(t.x-e.x)*(n.y-e.y)-(t.y-e.y)*(n.x-e.x),i=(t,n,r)=>Math.min(t.x,n.x)-e<=r.x&&r.x<=Math.max(t.x,n.x)+e&&Math.min(t.y,n.y)-e<=r.y&&r.y<=Math.max(t.y,n.y)+e;function a(t,n,a,o){let s=r(a,o,t),c=r(a,o,n),l=r(t,n,a),u=r(t,n,o);return!!((s>e&&c<-1e-9||s<-1e-9&&c>e)&&(l>e&&u<-1e-9||l<-1e-9&&u>e)||Math.abs(s)<=e&&i(a,o,t)||Math.abs(c)<=e&&i(a,o,n)||Math.abs(l)<=e&&i(t,n,a)||Math.abs(u)<=e&&i(t,n,o))}function o(e,t){let n=!1;for(let r=0,i=t.length-1;r<t.length;i=r++){let a=t[r],o=t[i];a.y>e.y!=o.y>e.y&&e.x<(o.x-a.x)*(e.y-a.y)/(o.y-a.y)+a.x&&(n=!n)}return n}function s(r){let i=r.openings;if(!i?.length)return[{a:r.a,b:r.b}];let a=t(r.a,r.b);if(a<=e)return[{a:r.a,b:r.b}];let o=i.map(e=>{let t=e.width/2/a;return[Math.max(0,e.offset-t),Math.min(1,e.offset+t)]}).sort((e,t)=>e[0]-t[0]),s=[],c=0;for(let[e,t]of o)e>c&&s.push({a:n(r.a,r.b,c),b:n(r.a,r.b,e)}),c=Math.max(c,t);return c<1&&s.push({a:n(r.a,r.b,c),b:r.b}),s}function c(e,t,n,r=12){if(!n)return[e,t];let i=[];for(let a=0;a<=r;a++){let o=a/r,s=1-o;i.push({x:s*s*e.x+2*s*o*n.x+o*o*t.x,y:s*s*e.y+2*s*o*n.y+o*o*t.y})}return i[0]=e,i[r]=t,i}function l(e){return c(e.a,e.b,e.curve)}function u(e,t){return e.height!==void 0&&e.height<t.height?e.height:null}function d(e){if(!e.curves?.some(e=>e))return e.points;let t=e.points.length,n=[];for(let r=0;r<t;r++){let i=c(e.points[r],e.points[(r+1)%t],e.curves[r]);for(let e=0;e<i.length-1;e++)n.push(i[e])}return n}function f(e){if(!e.length)return null;let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a of e)a.x<t&&(t=a.x),a.y<n&&(n=a.y),a.x>r&&(r=a.x),a.y>i&&(i=a.y);return{minX:t,minY:n,maxX:r,maxY:i}}function p(e,t){return e?t?{minX:Math.min(e.minX,t.minX),minY:Math.min(e.minY,t.minY),maxX:Math.max(e.maxX,t.maxX),maxY:Math.max(e.maxY,t.maxY)}:e:t}const m={drywall:{id:`drywall`,db:3,wall:!0,color:`#b8bcc6`,pattern:`solid`},wood:{id:`wood`,db:4,wall:!0,color:`#b98a5a`,pattern:`solid`},glass:{id:`glass`,db:3,wall:!0,color:`#7cc4e4`,pattern:`glass`},glass_lowe:{id:`glass_lowe`,db:15,wall:!0,color:`#4f8fb3`,pattern:`glass`},brick:{id:`brick`,db:8,wall:!0,color:`#c0634a`,pattern:`hatch`},block:{id:`block`,db:11,wall:!0,color:`#9a8f84`,pattern:`hatch`},concrete:{id:`concrete`,db:15,wall:!0,color:`#7d838c`,pattern:`dense`},reinforced:{id:`reinforced`,db:22,wall:!0,color:`#555b66`,pattern:`dense`},metal:{id:`metal`,db:30,wall:!0,color:`#3d4450`,pattern:`dense`},slab_wood:{id:`slab_wood`,db:8,wall:!1,color:`#b98a5a`,pattern:`solid`},slab_concrete:{id:`slab_concrete`,db:20,wall:!1,color:`#7d838c`,pattern:`dense`}};Object.values(m).filter(e=>e.wall),Object.values(m).filter(e=>!e.wall);function h(e,t){return e.materials[t]??m[t]?.db??0}var g=class{constructor(e,t=1){this.walls=e,this.cell=t,this.cells=/* @__PURE__ */ new Map,this.query=0,this.stamp=new Uint32Array(e.length);let n=f(e.flatMap(e=>[e.a,e.b]));this.minX=n?n.minX:0,this.minY=n?n.minY:0,this.cols=n?Math.max(1,Math.floor((n.maxX-n.minX)/t)+1):0,this.rows=n?Math.max(1,Math.floor((n.maxY-n.minY)/t)+1):0,e.forEach((e,t)=>{let n=this.col(Math.min(e.a.x,e.b.x)),r=this.col(Math.max(e.a.x,e.b.x)),i=this.row(Math.min(e.a.y,e.b.y)),a=this.row(Math.max(e.a.y,e.b.y));for(let e=i;e<=a;e++)for(let i=n;i<=r;i++){let n=e*this.cols+i,r=this.cells.get(n);r||this.cells.set(n,r=[]),r.push(t)}})}col(e){return Math.min(this.cols-1,Math.max(0,Math.floor((e-this.minX)/this.cell)))}row(e){return Math.min(this.rows-1,Math.max(0,Math.floor((e-this.minY)/this.cell)))}crossed(e,t){if(!this.walls.length)return[];++this.query===4294967295&&(this.stamp.fill(0),this.query=1);let n=[],r=this.query,i=(i,o)=>{if(i<0||o<0||i>=this.cols||o>=this.rows)return;let s=this.cells.get(o*this.cols+i);if(s)for(let i of s){if(this.stamp[i]===r)continue;this.stamp[i]=r;let o=this.walls[i];a(e,t,o.a,o.b)&&n.push(o)}},o={x0:this.minX,y0:this.minY,x1:this.minX+this.cols*this.cell,y1:this.minY+this.rows*this.cell},s=t.x-e.x,c=t.y-e.y,l=0,u=1,d=(e,t)=>{if(Math.abs(e)<1e-12)return t>=0;let n=t/e;if(e<0){if(n>u)return!1;n>l&&(l=n)}else{if(n<l)return!1;n<u&&(u=n)}return!0},f=1e-9;if(!d(-s,e.x-o.x0+f)||!d(s,o.x1-e.x+f)||!d(-c,e.y-o.y0+f)||!d(c,o.y1-e.y+f))return n;let p=e.x+s*l,m=e.y+c*l,h=e.x+s*u,g=e.y+c*u,_=Math.floor((p-this.minX)/this.cell),v=Math.floor((m-this.minY)/this.cell),y=Math.floor((h-this.minX)/this.cell),b=Math.floor((g-this.minY)/this.cell),x=s>0?1:s<0?-1:0,S=c>0?1:c<0?-1:0,C=u-l||1,w=x?this.cell/Math.abs(s*C):1/0,T=S?this.cell/Math.abs(c*C):1/0,E=(p-this.minX)/this.cell-_,D=(m-this.minY)/this.cell-v,O=x>0?(1-E)*w:x<0?E*w:1/0,k=S>0?(1-D)*T:S<0?D*T:1/0,A=(e,t)=>{for(let n=-1;n<=1;n++)for(let r=-1;r<=1;r++)i(e+r,t+n)},j=this.cols+this.rows+4;for(let e=0;e<j&&(A(_,v),_!==y||v!==b);e++)if(O<k?(_+=x,O+=w):(v+=S,k+=T),O>1+w&&k>1+T){A(_,v);break}return n}};const _=e=>-100+e*60/255;function v(e,t){return t?.applied&&e.autoCalibrate?{exponent:t.exponent,refLoss:e.refLoss1m+t.offsetDb}:{exponent:e.pathLossExponent,refLoss:e.refLoss1m}}const y=(e,t)=>({x:e.x+t.x,y:e.y+t.y});function b(e,t){return!t.x&&!t.y?e:{...e,walls:e.walls.map(e=>({...e,a:y(e.a,t),b:y(e.b,t),...e.curve?{curve:y(e.curve,t)}:{}})),rooms:e.rooms.map(e=>({...e,points:e.points.map(e=>y(e,t)),...e.curves?{curves:e.curves.map(e=>e?y(e,t):null)}:{}}))}}function x(e,t){let n=u(e,t),r=n===null?1/0:t.elevation+n;if(e.curve){let t=l(e),n=[];for(let i=0;i<t.length-1;i++)n.push({...e,a:t[i],b:t[i+1],top:r});return n}return s(e).map(t=>({...e,...t,top:r}))}function S(e,t,n,r,i){if(r===i)return r;let a=t.x-e.x,o=t.y-e.y,s=n.b.x-n.a.x,c=n.b.y-n.a.y,l=a*c-o*s;if(Math.abs(l)<1e-12)return Math.min(r,i);let u=((n.a.x-e.x)*c-(n.a.y-e.y)*s)/l;return r+(i-r)*Math.min(1,Math.max(0,u))}var C=class{constructor(e,t){this.floors=/* @__PURE__ */ new Map,this.stacks=/* @__PURE__ */ new Map,this.nodes=/* @__PURE__ */ new Map,this.emitters=[],this.settings=e.settings;let n=new Map((e.buildings??[]).map(e=>[e.id,{x:e.x,y:e.y}]));for(let t of[...e.floors].sort((e,t)=>e.level-t.level)){let e=this.stacks.get(t.buildingId)??[];e.push(t),this.stacks.set(t.buildingId,e)}for(let[e,t]of this.stacks){let r=n.get(e)??{x:0,y:0};t.forEach((t,n)=>{let i=b(t,r);this.floors.set(t.id,{floor:i,order:n,grid:new g(i.walls.flatMap(e=>x(e,i)),1),buildingId:e,offset:r})})}for(let[n,r]of Object.entries(e.placements)){let e=t.get(n),i=this.floors.get(r.floorId);if(!e||!i)continue;let a={ieee:n,type:e,floorId:r.floorId,pos:y(r,i.offset),height:r.height??1,tx:r.txPower??w(this.settings,e)};this.nodes.set(n,a),(e===`Coordinator`||e===`Router`)&&this.emitters.push(a)}}offsetOf(e){return this.floors.get(e)?.offset??{x:0,y:0}}absZ(e,t){return(this.floors.get(e)?.floor.elevation??0)+t}obstruction(e,t,n,r,i=1,a=1){let o=this.floors.get(e),s=this.floors.get(n);if(!o||!s)return 0;let c=o.floor.elevation+i,l=s.floor.elevation+a,u=this.addWallLoss(0,s.grid,t,r,c,l);if(o!==s&&(u=this.addWallLoss(u,o.grid,t,r,c,l),o.buildingId===s.buildingId)){let e=this.stacks.get(o.buildingId),t=Math.min(o.order,s.order),n=Math.max(o.order,s.order);for(let r=t+1;r<=n;r++)u+=h(this.settings,e[r].slab)}return u}addWallLoss(e,t,n,r,i,a){for(let o of t.crossed(n,r))o.top!==1/0&&S(n,r,o,i,a)>o.top||(e+=h(this.settings,o.material));return e}distance(e,t,n,r,i,a){let o=this.absZ(r,a)-this.absZ(e,n);return Math.max(.5,Math.hypot(i.x-t.x,i.y-t.y,o))}rssi(e,t,n,r,i){let a=this.distance(e.floorId,e.pos,e.height,t,n,r);return e.tx-i.refLoss-10*i.exponent*Math.log10(a)-this.obstruction(e.floorId,e.pos,t,n,e.height,r)}rssiUpperBound(e,t,n,r,i){let a=this.distance(e.floorId,e.pos,e.height,t,n,r);return e.tx-i.refLoss-10*i.exponent*Math.log10(a)}bestRssi(e,t,n,r,i){let a=-1/0;for(let o of this.emitters){if(o.ieee===i||this.rssiUpperBound(o,e,t,n,r)<=a)continue;let s=this.rssi(o,e,t,n,r);s>a&&(a=s)}return a}};function w(e,t){return t===`Unknown`?e.defaultTx.EndDevice:e.defaultTx[t]}function T(e,t){let n=[],r=[],i=e.settings.refLoss1m,a=(t,i,a)=>{if(a===null||a<=0||a>=250)return;let o=e.nodes.get(t),s=e.nodes.get(i);if(!o||!s)return;let c=e.distance(o.floorId,o.pos,o.height,s.floorId,s.pos,s.height),l=e.obstruction(o.floorId,o.pos,s.floorId,s.pos,o.height,s.height);n.push(10*Math.log10(c)),r.push(o.tx-_(a)-l)};for(let e of t)a(e.a,e.b,e.lqi_ab),a(e.b,e.a,e.lqi_ba);let o=n.length,s={applied:!1,offsetDb:0,exponent:e.settings.pathLossExponent,rmse:null,samples:o};if(o<3)return s;let c=E(n),l=E(r),u=0,d=0;for(let e=0;e<o;e++)u+=(n[e]-c)**2,d+=(n[e]-c)*(r[e]-l);let f=u>.5?d/u:e.settings.pathLossExponent;f=D(f,1.6,4);let p=D(l-f*c-i,-20,20),m=0;for(let e=0;e<o;e++)m+=(r[e]-(i+p+f*n[e]))**2;return{applied:!0,offsetDb:O(p,1),exponent:O(f,2),rmse:O(Math.sqrt(m/o),1),samples:o}}const E=e=>e.reduce((e,t)=>e+t,0)/e.length,D=(e,t,n)=>Math.min(n,Math.max(t,e)),O=(e,t)=>Math.round(e*10**t)/10**t,k=[[-100,[220,38,38,170]],[-92,[234,88,12,150]],[-84,[234,179,8,125]],[-74,[132,204,22,85]],[-62,[34,197,94,50]],[-55,[16,185,129,34]]];function A(e){if(e<=k[0][0])return[...k[0][1]];let t=k[k.length-1];if(e>=t[0])return[...t[1]];for(let t=1;t<k.length;t++){let[n,r]=k[t];if(e<=n){let[i,a]=k[t-1],o=(e-i)/(n-i);return[0,1,2,3].map(e=>Math.round(a[e]+(r[e]-a[e])*o))}}return[...t[1]]}const j=[.1,.125,.15,.2,.25,.3,.4,.5,.75,1,1.5,2];function M(e,t,n){return{x:e.originX+(t+.5)*e.cell,y:e.originY+(n+.5)*e.cell}}function N(e,t,n){let r=e.floors.get(t);if(!r)return null;let{floor:i}=r,a=i.rooms.filter(e=>e.points.length>=3),s=a.map(d),c=[...e.nodes.values()].filter(e=>e.floorId===t).map(e=>e.pos),u=a.length?f(s.flat()):f(i.walls.flatMap(e=>l(e)));if(a.length||(u=p(u,f(c))),!u||!e.emitters.length)return null;let m=+!a.length,h=u.minX-m,g=u.minY-m,_=Math.max(1,u.maxX-u.minX+2*m),v=Math.max(1,u.maxY-u.minY+2*m),y=Math.max(.1,Math.sqrt(_*v/4e4)),b=j.find(e=>e>=y)??Math.ceil(y),x=Math.ceil(_/b),S=Math.ceil(v/b),C={floorId:t,originX:h,originY:g,cell:b,cols:x,rows:S,values:new Float32Array(x*S),mask:new Uint8Array(x*S)};for(let r=0;r<S;r++)for(let i=0;i<x;i++){let c=r*x+i,l=M(C,i,r),u=!a.length||s.some(e=>o(l,e));C.mask[c]=+!!u,C.values[c]=u?e.bestRssi(t,l,1,n):-1/0}return C}function P(e,t,n,r,i=3){let a=[];for(let e=0;e<n.mask.length;e++)n.mask[e]&&a.push(e);if(!a.length)return[];let o=n.cell*n.cell,s=Math.max(1,Math.ceil(Math.sqrt(a.length/2500))),c=Math.max(Math.max(1,Math.round(1/n.cell)),Math.ceil(Math.sqrt(a.length/400))),l=[],u=[];for(let e of a){let t=e%n.cols,r=Math.floor(e/n.cols);t%s===0&&r%s===0&&l.push({pt:M(n,t,r),value:n.values[e],weight:o*s*s}),t%c===Math.floor(c/2)&&r%c===Math.floor(c/2)&&u.push({pt:M(n,t,r),value:n.values[e],weight:0})}let d=[...e.nodes.values()].filter(e=>e.type===`EndDevice`||e.type===`Unknown`).map(t=>({node:t,value:e.bestRssi(t.floorId,t.pos,t.height,r)})),f=w(e.settings,`Router`),p=[],m=[];for(let n=0;n<i;n++){let i=null;for(let a of u){if(a.value<-80)continue;let o={ieee:`__suggest_${n}`,type:`Router`,floorId:t,pos:a.pt,height:1,tx:f},s=0;for(let n of l)n.value>=-85||e.rssiUpperBound(o,t,n.pt,1,r)<-85||e.rssi(o,t,n.pt,1,r)>=-85&&(s+=n.weight);let c=[];for(let t of d)t.value>=-85||e.rssi(o,t.node.floorId,t.node.pos,t.node.height,r)>=-85&&c.push(t.node.ieee);let u=s+c.length*10;(!i||u>i.score)&&(i={cand:a,score:u,area:s,fixed:c})}if(!i||i.score<2)break;let a={ieee:`__suggest_${n}`,type:`Router`,floorId:t,pos:i.cand.pt,height:1,tx:f};p.push(a),m.push({pos:i.cand.pt,floorId:t,gainArea:Math.round(i.area*10)/10,fixedDevices:i.fixed,rssiFromMesh:Math.round(i.cand.value)});let o=(t,n,i,o)=>Math.max(o,e.rssi(a,n,t,i,r));for(let e of l)e.value=o(e.pt,t,1,e.value);for(let e of u)e.value=o(e.pt,t,1,e.value);for(let e of d)e.value=o(e.node.pos,e.node.floorId,e.node.height,e.value)}return m}function F(e){let t=performance.now(),n=new Map(e.devices.map(e=>[e.ieee,e.type])),r=new C(e.project,n),i=T(r,e.links),a=v(e.project.settings,i),o={};for(let e of r.nodes.values()){let t=r.bestRssi(e.floorId,e.pos,e.height,a,e.ieee);Number.isFinite(t)&&(o[e.ieee]=Math.round(t))}let s=[],c=[];for(let t of e.floorIds){let n=N(r,t,a);if(!n)continue;let i=new Uint8ClampedArray(n.cols*n.rows*4);for(let e=0;e<n.values.length;e++)n.mask[e]&&i.set(A(n.values[e]),e*4);s.push({floorId:n.floorId,originX:n.originX,originY:n.originY,cell:n.cell,cols:n.cols,rows:n.rows,rgba:i,values:n.values}),e.suggest&&c.push(...P(r,t,n,a))}return{floorIds:e.floorIds,heats:s,calibration:i,suggestions:c,deviceRssi:o,elapsedMs:Math.round(performance.now()-t)}}self.onmessage=e=>{let{id:t,req:n}=e.data;try{let e=F(n),r=e.heats.flatMap(e=>[e.rgba.buffer,e.values.buffer]);self.postMessage({id:t,result:e},r)}catch(e){self.postMessage({id:t,error:String(e)})}};",Cs=typeof self<`u`&&self.Blob&&new Blob([`URL.revokeObjectURL(import.meta.url);`,Ss],{type:`text/javascript;charset=utf-8`});function ws(e){let t;try{if(t=Cs&&(self.URL||self.webkitURL).createObjectURL(Cs),!t)throw``;let n=new Worker(t,{type:`module`,name:e?.name});return n.addEventListener(`error`,()=>{(self.URL||self.webkitURL).revokeObjectURL(t)}),n}catch{return new Worker(`data:text/javascript;charset=utf-8,`+encodeURIComponent(Ss),{type:`module`,name:e?.name})}}var Ts=class{constructor(e,t=e=>console.warn(`[zigbee-floorplan] RF`,e),n=150){this.onResult=e,this.onError=t,this.debounceMs=n,this.worker=null,this.seq=0,this.busy=!1,this.pending=null,this.lastKey=``}request(e){let t=JSON.stringify(e);t!==this.lastKey&&(this.lastKey=t,clearTimeout(this.timer),this.timer=setTimeout(()=>{this.pending=e,this.pump()},this.debounceMs))}invalidate(){this.lastKey=``}dispose(){clearTimeout(this.timer),this.worker?.terminate(),this.worker=null}ensureWorker(){return this.worker||(this.worker=new ws,this.worker.onmessage=e=>{this.busy=!1,e.data.result?this.onResult(e.data.result):e.data.error&&this.onError(e.data.error),this.pump()},this.worker.onerror=e=>{this.busy=!1,this.onError(e.message),this.pump()}),this.worker}pump(){if(this.busy||!this.pending)return;let e=this.pending;this.pending=null,this.busy=!0,this.ensureWorker().postMessage({id:++this.seq,req:e})}},Es=class extends C{static{this.properties={device:{attribute:!1},placement:{attribute:!1},network:{attribute:!1},floors:{attribute:!1},rssi:{attribute:!1},t:{attribute:!1},closable:{type:Boolean},editable:{type:Boolean}}}constructor(){super(),this.floors=[],this.network=null,this.closable=!1,this.editable=!1}fire(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}neighbors(){let e=this.device,t=ha(this.network),n=new Map((this.network?.devices??[]).map(e=>[e.ieee,e])),r={"detail.parent":0,"detail.child":1,"detail.neighbor":2};return(this.network?.links??[]).filter(t=>t.a===e.ieee||t.b===e.ieee).map(i=>{let a=i.a===e.ieee?i.b:i.a,o=t.uplink.get(e.ieee)===a?`detail.parent`:t.uplink.get(a)===e.ieee?`detail.child`:`detail.neighbor`;return{link:i,other:n.get(a),ieee:a,role:o,rank:r[o]}}).sort((e,t)=>e.rank-t.rank||(t.link.lqi??-1)-(e.link.lqi??-1))}render(){let e=this.device;if(!e)return S;let t=this.t,n=xa(e,this.rssi),r=this.floors.find(e=>e.id===this.placement?.floorId),i=this.neighbors(),a=ha(this.network),o=new Map((this.network?.devices??[]).map(e=>[e.ieee,e])),s=a.uplink.get(e.ieee)??null,c=s?o.get(s):void 0,l=s?this.network?.links.find(t=>la(t.a,t.b)===la(e.ieee,s)):void 0,u=a.hops.get(e.ieee)??null,d=a.children.get(e.ieee)??[],f=e.type!==`Coordinator`&&s===null&&!!this.network?.devices.length,p=vs(t,e.last_seen);return y`
      <div class="head">
        <div class="avatar" style="--c:${va[e.type]};--h:${ba[n]}">${Y(ya[e.type],24)}</div>
        <div class="title">
          <h3>${e.name}</h3>
          <div class="sub">${t(`type.${e.type}`)}${e.vendor?y` · ${e.vendor}`:S}</div>
        </div>
        ${this.closable?y`<button class="icon-btn" @click=${()=>this.fire(`zfp-close`)} aria-label=${t(`action.close`)}>
              ${Y(zt)}
            </button>`:S}
      </div>

      <div class="stats">
        <div class="stat">
          <span class="k">${t(`detail.lqi`)}</span>
          <span class="v" style="color:${Sa(e.lqi)}">${e.lqi??`—`}</span>
        </div>
        <div class="stat">
          <span class="k">${t(`detail.estimated`)}</span>
          <span class="v">${this.rssi===void 0?`—`:y`${this.rssi}<small> dBm</small>`}</span>
          ${this.rssi===void 0?S:y`<span class="band">${t(`band.${ca(this.rssi)}`)}</span>`}
        </div>
        ${e.battery===null?S:y`<div class="stat">
              <span class="k">${t(`detail.battery`)}</span>
              <span class="v" style=${e.battery<=15?`color:var(--zfp-error)`:``}>${e.battery}<small>%</small></span>
            </div>`}
      </div>

      <div class="route">
        ${e.type===`Coordinator`?y`<span class="route-note">${t(`detail.is_coordinator`)}</span>`:s&&c?y`<div class="route-row" @mouseenter=${()=>this.fire(`zfp-highlight`,{ieee:s})}
                @mouseleave=${()=>this.fire(`zfp-highlight`,{ieee:null})}
                @click=${()=>this.fire(`zfp-open-device`,{ieee:s})}>
                <span class="k">${t(`detail.connects_via`)}</span>
                <span class="v"><span class="dot" style="background:${va[c.type]}"></span>${c.name}
                  ${l?.lqi==null?S:y`<span class="lqi" style="background:${Sa(l.lqi)}">${l.lqi}</span>`}</span>
              </div>
              <div class="route-row"><span class="k">${t(`detail.hops`)}</span>
                <span class="v">${u===1?t(`detail.hop_one`):t(`detail.hops_value`,{n:u??`?`})}</span></div>`:f?y`<div class="warn-box">${t(`detail.no_link_hint`)}</div>`:S}
        ${d.length?y`<div class="route-row"><span class="k">${t(`detail.children`)}</span>
              <span class="v">${t(`detail.child_count`,{n:d.length})}</span></div>`:S}
      </div>

      <dl>
        ${e.model?y`<dt>${t(`detail.model`)}</dt><dd>${e.model}</dd>`:S}
        <dt>${t(`detail.ieee`)}</dt><dd class="mono">${e.ieee}</dd>
        ${e.power_source?y`<dt>${t(`detail.power`)}</dt><dd>${e.power_source}</dd>`:S}
        ${p?y`<dt>${t(`detail.last_seen`)}</dt><dd>${p}</dd>`:S}
        <dt>${t(`detail.floor`)}</dt><dd>${r?r.name:t(`detail.not_placed`)}</dd>
      </dl>

      <div class="section-title">${t(`detail.neighbors`)}</div>
      ${i.length?y`<ul class="neighbors">
            ${i.map(e=>y`<li
                draggable=${this.editable?`true`:`false`}
                @dragstart=${t=>{t.dataTransfer?.setData(as,e.ieee),t.dataTransfer&&(t.dataTransfer.effectAllowed=`move`)}}
                @mouseenter=${()=>this.fire(`zfp-highlight`,{ieee:e.ieee})}
                @mouseleave=${()=>this.fire(`zfp-highlight`,{ieee:null})}
                @click=${()=>this.fire(`zfp-open-device`,{ieee:e.ieee})}
              >
                <span class="dot" style="background:${va[e.other?.type??`Unknown`]}"></span>
                <span class="name">${e.other?.name??e.ieee}</span>
                <span class="role">${t(e.role)}</span>
                <span class="lqi" style="background:${Sa(e.link.lqi)}">${e.link.lqi??`?`}</span>
              </li>`)}
          </ul>`:y`<p class="muted small">${t(`detail.no_neighbors`)}</p>`}

      <div class="actions">
        ${this.placement?y`<button class="btn small" @click=${()=>this.fire(`zfp-locate`,{ieee:e.ieee})}>
              ${Y(Ht,16)} ${t(`action.locate`)}
            </button>`:this.editable?y`<button class="btn small primary" @click=${()=>this.fire(`zfp-place`,{ieee:e.ieee})}>
                ${t(`action.place`)}
              </button>`:S}
        ${e.ha_device_id?y`<button class="btn small" @click=${()=>this.fire(`zfp-open-ha`,{id:e.ha_device_id})}>
              ${Y(pn,16)} ${t(`action.open_in_ha`)}
            </button>`:S}
        ${this.placement&&this.editable?y`<button class="btn small danger" @click=${()=>this.fire(`zfp-unplace`,{ieee:e.ieee})}>
              ${t(`action.unplace`)}
            </button>`:S}
      </div>
    `}static{this.styles=[Ja,Ya,o`
      :host {
        display: grid;
        gap: 16px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--c);
        background: color-mix(in srgb, var(--c) 12%, var(--zfp-surface));
        box-shadow: 0 0 0 3px var(--h);
        flex: none;
      }
      .title {
        flex: 1;
        min-width: 0;
      }
      h3 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sub {
        font-size: 13px;
        color: var(--zfp-text-2);
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
        gap: 8px;
      }
      .stat {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--zfp-surface-2);
        display: grid;
        gap: 2px;
      }
      .stat .k {
        font-size: 11px;
        color: var(--zfp-text-2);
      }
      .stat .v {
        font-size: 20px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .stat small {
        font-size: 12px;
        font-weight: 500;
        color: var(--zfp-text-2);
      }
      .stat .band {
        font-size: 11px;
        color: var(--zfp-text-2);
      }
      .route {
        display: grid;
        gap: 4px;
        font-size: 13px;
      }
      .route-row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        gap: 6px 12px;
        padding: 6px 8px;
        border-radius: 8px;
        background: var(--zfp-surface-2);
        min-width: 0;
      }
      .route-row[onclick],
      .route-row:hover {
        background: var(--zfp-surface-3);
      }
      .route-row .k {
        color: var(--zfp-text-2);
      }
      .route-row .v {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 6px;
        font-weight: 500;
        min-width: 0;
        overflow-wrap: anywhere;
        text-align: right;
      }
      .route-note {
        color: var(--zfp-text-2);
        font-style: italic;
      }
      .warn-box {
        padding: 8px 10px;
        border-radius: 8px;
        background: color-mix(in srgb, var(--zfp-warning) 14%, transparent);
        color: var(--zfp-warning);
        line-height: 1.45;
      }
      dl {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 6px 16px;
        margin: 0;
        font-size: 13px;
      }
      dt {
        color: var(--zfp-text-2);
      }
      dd {
        margin: 0;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12px;
      }
      .neighbors {
        list-style: none;
        margin: -4px 0 0;
        padding: 0;
        display: grid;
        gap: 2px;
      }
      .neighbors li {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 8px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 13px;
      }
      .neighbors li:hover {
        background: var(--zfp-surface-2);
      }
      .neighbors li[draggable="true"] {
        cursor: grab;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex: none;
      }
      .name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .role {
        font-size: 11px;
        color: var(--zfp-text-3);
      }
      .lqi {
        min-width: 30px;
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        color: #fff;
        border-radius: 9px;
        padding: 1px 6px;
      }
      .small {
        font-size: 13px;
        margin: 0;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .section-title {
        margin-bottom: 0;
      }
    `]}};customElements.get(`zfp-device-detail`)||customElements.define(`zfp-device-detail`,Es);var Ds=class extends C{static{this.properties={_req:{state:!0}}}constructor(){super(),this._req=null}confirm(e){return this.open({...e}).then(e=>e!==null)}prompt(e){return this.open({title:e.title,confirmText:e.confirmText,cancelText:e.cancelText,input:{label:e.label,value:e.value??``,type:e.type??`text`,min:e.min,step:e.step}})}open(e){return this._req?.resolve(null),new Promise(t=>{this._req={...e,resolve:t},this.updateComplete.then(()=>{this.renderRoot.querySelector(`dialog`)?.showModal();let e=this.renderRoot.querySelector(`input`);e?.focus(),e?.select()})})}finish(e){let t=this._req;if(!t)return;let n=e?``:null;if(e&&t.input){let e=this.renderRoot.querySelector(`input`);if(!e.reportValidity())return;n=e.value}this.renderRoot.querySelector(`dialog`)?.close(),this._req=null,t.resolve(n)}render(){let e=this._req;return e?y`<dialog
      @cancel=${e=>{e.preventDefault(),this.finish(!1)}}
      @click=${e=>{e.target===e.currentTarget&&this.finish(!1)}}
    >
      <form
        method="dialog"
        @submit=${e=>{e.preventDefault(),this.finish(!0)}}
      >
        <h2>${e.title}</h2>
        ${e.message?y`<p>${e.message}</p>`:S}
        ${e.input?y`<label class="field"
              ><span>${e.input.label}</span>
              <input
                .type=${e.input.type}
                .value=${e.input.value}
                min=${e.input.min??S}
                step=${e.input.step??`any`}
                required
            /></label>`:S}
        <div class="actions">
          <button type="button" class="btn" @click=${()=>this.finish(!1)}>${e.cancelText}</button>
          <button type="submit" class="btn primary ${e.danger?`danger-fill`:``}">${e.confirmText}</button>
        </div>
      </form>
    </dialog>`:S}static{this.styles=[Ja,Ya,o`
      dialog {
        border: none;
        border-radius: 20px;
        padding: 0;
        width: min(420px, calc(100vw - 32px));
        background: var(--zfp-surface);
        color: var(--zfp-text);
        box-shadow: var(--zfp-shadow-lg);
      }
      dialog[open] {
        animation: pop 0.18s var(--zfp-ease);
      }
      dialog::backdrop {
        background: rgba(0, 0, 0, 0.35);
        backdrop-filter: blur(2px);
      }
      @keyframes pop {
        from {
          transform: scale(0.96);
          opacity: 0;
        }
      }
      form {
        padding: 24px;
        display: grid;
        gap: 16px;
      }
      h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 500;
      }
      p {
        margin: 0;
        color: var(--zfp-text-2);
        line-height: 1.5;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 4px;
      }
      .danger-fill {
        background: var(--zfp-error);
      }
    `]}};customElements.get(`zfp-dialog`)||customElements.define(`zfp-dialog`,Ds);var Os=(()=>{try{return new URL(import.meta.url).searchParams.get(`v`)}catch{return null}})();function ks(e){return!!e&&!!Os&&e!==Os}var As=class extends C{static{this.properties={_items:{state:!0}}}constructor(){super(),this.seq=0,this._items=[]}show(e,t=`info`,n=4500){let r=++this.seq;this._items=[...this._items.filter(t=>t.message!==e),{id:r,message:e,kind:t}].slice(-3),setTimeout(()=>this.dismiss(r),n)}dismiss(e){this._items=this._items.filter(t=>t.id!==e)}render(){return y`<div class="stack ${this._items.length?`has-items`:``}" role="status" aria-live="polite">
      ${T(this._items,e=>e.id,e=>y`<div class="toast ${e.kind}">
          ${Y(e.kind===`error`?kt:It,18)}
          <span>${e.message}</span>
          <button class="icon-btn" @click=${()=>this.dismiss(e.id)} aria-label="close">${Y(zt,16)}</button>
        </div>`)}
    </div>`}static{this.styles=[Ja,Ya,o`
      :host {
        display: block;
        /* empty space around the toasts lets clicks through to whatever is below */
        pointer-events: none;
      }
      .stack {
        display: grid;
        justify-items: center;
        gap: 8px;
      }
      /* room above whatever the host stacks below the toasts (the tool hint) */
      .stack.has-items {
        margin-bottom: 8px;
      }
      .toast {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 6px 6px 6px 14px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--zfp-text) 92%, var(--zfp-surface));
        color: var(--zfp-surface);
        font-size: 14px;
        box-shadow: var(--zfp-shadow-lg);
        animation: rise 0.22s var(--zfp-ease);
        pointer-events: auto;
      }
      .toast > .icon,
      .toast > .icon-btn {
        flex: none;
      }
      .toast span {
        min-width: 0;
        overflow-wrap: break-word;
      }
      .toast.error .icon {
        color: #fca5a5;
      }
      .toast .icon-btn {
        color: inherit;
        width: 28px;
        height: 28px;
      }
      @keyframes rise {
        from {
          transform: translateY(12px);
          opacity: 0;
        }
      }
    `]}};customElements.get(`zfp-toast`)||customElements.define(`zfp-toast`,As);var js=o`
  section {
    display: grid;
    gap: 12px;
  }
  section.tight {
    gap: 8px;
  }
  .opening {
    display: grid;
    gap: 10px;
    justify-items: stretch;
  }
  .opening > .btn {
    justify-self: start;
  }
  .opening > .btn.flip-side[aria-pressed="true"] {
    background: color-mix(in srgb, var(--zfp-accent) 16%, var(--zfp-surface-2));
    color: var(--zfp-accent);
  }
  .side-arrow {
    font-size: 15px;
    line-height: 1;
  }
  .opening + .opening {
    padding-top: 12px;
    border-top: 1px solid var(--zfp-divider);
  }
  .section-title {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .count {
    font-weight: 600;
    color: var(--zfp-text-3);
    background: var(--zfp-surface-3);
    border-radius: 8px;
    padding: 0 6px;
    letter-spacing: 0;
  }
  .empty-pane {
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 32px 12px;
    text-align: center;
    color: var(--zfp-text-3);
  }
  .empty-pane p {
    margin: 0;
    color: var(--zfp-text-2);
    line-height: 1.5;
    font-size: 14px;
  }
  .hint {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--zfp-text-2);
    display: flex;
    gap: 6px;
    align-items: flex-start;
  }
  .hint.ok {
    color: var(--zfp-success);
  }
  .kv {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--zfp-text-2);
  }
  .kv b {
    color: var(--zfp-text);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .kv.selection-row {
    align-items: center;
  }
  .material-swatch {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--zfp-text-2);
    margin-top: -4px;
  }
  .material-swatch span {
    width: 28px;
    height: 8px;
    border-radius: 4px;
    background: var(--c);
  }
  .btn-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    cursor: pointer;
  }
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 12px;
    border-radius: 20px;
    background: var(--zfp-surface-2);
    color: var(--zfp-text-2);
  }
  .search input {
    border: none;
    background: none;
    height: 100%;
    padding: 0;
    outline: none;
  }
  .dev-list,
  .sugg-list,
  .link-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .dev-row,
  .sugg-list li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border-radius: 10px;
    cursor: pointer;
    transition: background 0.12s;
  }
  .dev-row:hover,
  .sugg-list li:hover {
    background: var(--zfp-surface-2);
  }
  .dev-row.selected {
    background: var(--zfp-accent-soft);
  }
  .dev-row[draggable="true"] {
    cursor: grab;
  }
  .dev-icon {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--c);
    background: color-mix(in srgb, var(--c) 12%, var(--zfp-surface));
    box-shadow: inset 0 0 0 2px var(--h);
    flex: none;
  }
  .dev-text {
    flex: 1;
    min-width: 0;
    display: grid;
  }
  .dev-name {
    font-size: 14px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dev-sub {
    font-size: 12px;
    color: var(--zfp-text-2);
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .no-link {
    color: var(--zfp-warning);
  }
  .dev-sub {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .lqi-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .num {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--zfp-accent);
    color: var(--zfp-on-accent);
    font-size: 13px;
    font-weight: 700;
    flex: none;
  }
  .legend {
    display: grid;
    gap: 6px;
    font-size: 13px;
  }
  .legend div {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .legend .muted {
    margin-left: auto;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
  .sw {
    width: 22px;
    height: 12px;
    border-radius: 4px;
    opacity: 0.85;
  }
  .link-list li {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    padding: 6px 8px;
    border-radius: 8px;
  }
  .link-list li:hover {
    background: var(--zfp-surface-2);
  }
  .link-list span:not(.lqi):not(.muted) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  .swatches {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .swatch {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid transparent;
    cursor: pointer;
    padding: 0;
    box-shadow: inset 0 0 0 2px var(--zfp-surface);
  }
  .swatch.on {
    border-color: var(--zfp-text);
  }
  .building-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
  }
  .building-card {
    display: grid;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--zfp-divider);
    border-left: 4px solid var(--b);
    transition: opacity 0.15s;
  }
  .building-card.hidden {
    opacity: 0.55;
  }
  .b-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .b-swatch {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--b);
    flex: none;
  }
  .lqi {
    min-width: 28px;
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    color: #fff;
    border-radius: 9px;
    padding: 1px 6px;
    margin-left: auto;
  }
`;function Ms(e){let t=[];if(e.staleBundle&&t.push({id:`update`}),!e.planVisible)return t;let n=e.network;if(n===null||!n.devices.length&&n.bridge_online===null)t.push({id:`no_data`});else if(n.bridge_online===!1)t.push({id:`bridge_offline`});else if(n.scan.status!==`scanning`){if(!n.links.length)e.isAdmin&&n.devices.length&&t.push({id:`scan_hint`});else if(!e.unlinkedDismissed){let e=ha(n),r=n.devices.filter(t=>t.type!==`Coordinator`&&e.uplink.get(t.ieee)===null).length;r&&t.push({id:`unlinked`,count:r})}}return t}var Ns=`zigbee-floorplan:unlinked-dismissed`;function Ps(){try{return globalThis.sessionStorage??null}catch{return null}}function Fs(e=Ps()){try{return e?.getItem(Ns)===`1`}catch{return!1}}function Is(e=Ps()){try{e?.setItem(Ns,`1`)}catch{}}var Ls=(e,t=2)=>(Math.round(e*10**t)/10**t).toString(),Rs=(e,t)=>e(`material.${t}`);function $(e,t,n,r={}){let i=Number.isFinite(t)?String(t):``;return y`<label class="field"
    ><span>${e}</span>
    <input
      type="number"
      .value=${i}
      placeholder=${r.placeholder??S}
      min=${r.min??S}
      max=${r.max??S}
      step=${r.step??`any`}
      ?disabled=${r.disabled}
      @change=${e=>{let t=e.target,a=t.value.trim(),o=parseFloat(a);if(t.value=i,a===``&&r.onClear)r.onClear();else if(!Number.isFinite(o))return;else if(r.reject&&r.min!==void 0&&o<r.min)return;else n(r.min===void 0?o:Math.max(r.min,o))}}
  /></label>`}function zs(e,t,n,r,i,a=!1){return y`<select
    ?disabled=${a}
    @change=${e=>i(e.target.value)}
  >
    ${n===``?y`<option value="" selected disabled>—</option>`:S}
    ${r.map(r=>y`<option value=${r.id} ?selected=${r.id===n}>
        ${Rs(e,r.id)} · ${Yn(t,r.id)} dB
      </option>`)}
  </select>`}function Bs(e){let{t,floor:n,selection:r,project:i}=e;if(!n||!r.length)return y`<div class="empty-pane">${Y(cn,32)}<p>${t(`inspector.empty`)}</p></div>`;let a=r.filter(e=>e.startsWith(z)).map(e=>e.slice(z.length));if(a.length===1&&r.length===1)return Hs(e,a[0]);let o=n.walls.filter(e=>r.includes(e.id)),s=n.rooms.filter(e=>r.includes(e.id)),c=[];if(o.length){let r=new Set(o.map(e=>e.material)),a=new Set(o.map(e=>e.thickness)),s=r.size===1?o[0].material:``,l=o.reduce((e,t)=>e+mt(N(t)),0),u=o.length===1&&!o[0].curve?o[0]:null,d=o.map(e=>e.id),f=new Set(o.map(e=>_t(e,n))),p=f.size===1?[...f][0]:null;c.push(y`<section>
      <div class="section-title">${o.length===1?t(`inspector.wall`):t(`inspector.walls`,{n:o.length})}</div>
      <label class="field"
        ><span>${t(`inspector.material`)}</span>
        ${zs(t,i.settings,s,qn,t=>e.editWalls(d,{material:t}),!e.canEdit)}
      </label>
      ${s?y`<div class="material-swatch" style="--c:${Kn[s].color}">
            <span></span>${t(`inspector.attenuation`,{db:Yn(i.settings,s)})}
          </div>`:S}
      <div class="row">
        ${$(t(`inspector.thickness`),a.size===1?o[0].thickness:NaN,t=>e.editWalls(d,{thickness:t}),{min:.02,step:.01,disabled:!e.canEdit,placeholder:`—`})}
        ${u?$(t(`inspector.length_m`),Math.round(O(u.a,u.b)*1e3)/1e3,t=>e.setWallLength(u.id,t),{min:jr,reject:!0,step:.01,disabled:!e.canEdit}):y`<label class="field"><span>${t(`inspector.length`)}</span><input type="text" readonly .value=${`${Ls(l)} m`} /></label>`}
      </div>
      ${$(t(`inspector.wall_height`),p??NaN,t=>e.edit(e=>pi(e,n.id,d,t)),{min:ht,step:.1,disabled:!e.canEdit,placeholder:f.size>1?`—`:`${t(`inspector.wall_full`)} · ${Ls(n.height)} m`,onClear:()=>e.edit(e=>pi(e,n.id,d,void 0))})}
    </section>`)}if(o.length===1&&(o[0].openings?.length??0)>0){let r=o[0];c.push(y`<section>
      <div class="section-title">${t(`inspector.openings`)}</div>
      ${r.openings.map(a=>{let o=bt(r,a);return y`<div class="opening">
          <label class="field"><span>${t(`inspector.material`)}</span>
            ${zs(t,i.settings,a.material,qn,t=>e.editOpening(r.id,a.id,{material:t}),!e.canEdit)}
          </label>
          <div class="row">
            ${$(t(`inspector.width`),a.width,t=>e.editOpening(r.id,a.id,{width:t}),{min:Ar,step:.1,disabled:!e.canEdit})}
            <label class="field"><span>${t(`inspector.hinge`)}</span>
              <select ?disabled=${!e.canEdit} @change=${t=>e.editOpening(r.id,a.id,{swing:t.target.value})}>
                <option value="left" ?selected=${a.swing===`left`}>${t(`inspector.hinge_left`)}</option>
                <option value="right" ?selected=${a.swing===`right`}>${t(`inspector.hinge_right`)}</option>
                <option value="none" ?selected=${a.swing===`none`}>${t(`inspector.hinge_none`)}</option>
              </select>
            </label>
          </div>
          ${o?y`<button class="btn small flip-side" aria-pressed=${a.flip?`true`:`false`}
                title=${t(`inspector.flip_side_hint`)} ?disabled=${!e.canEdit}
                @click=${()=>e.edit(e=>_i(e,n.id,r.id,a.id))}>
                <span class="side-arrow" aria-hidden="true">${Ct(o)}</span>${t(`inspector.flip_side`)}</button>`:S}
          ${e.canEdit?y`<button class="btn small danger" @click=${()=>e.removeOpening(r.id,a.id)}>
                ${Y(Gt,16)} ${t(`action.remove`)}</button>`:S}
        </div>`})}
    </section>`)}for(let r of s)c.push(y`<section>
      <div class="section-title">${t(`inspector.room`)}</div>
      <label class="field"
        ><span>${t(`inspector.room_name`)}</span>
        <input
          type="text"
          .value=${r.name}
          ?disabled=${!e.canEdit}
          @change=${t=>e.editRoom(r.id,{name:t.target.value})}
      /></label>
      <div class="kv"><span>${t(`inspector.area`)}</span><b>${Ls(M(P(r)),1)} m²</b></div>
      ${Vs(e,n,r)}
    </section>`);let l=(n.items??[]).filter(e=>r.includes(e.id));for(let n of l)c.push(y`<section>
      <div class="section-title">${Y(F[n.type].icon,16)} ${t(`item.${n.type}`)}</div>
      <label class="field"><span>${t(`inspector.item_name`)}</span>
        <input type="text" .value=${n.name} ?disabled=${!e.canEdit}
          @change=${t=>e.editItem(n.id,{name:t.target.value})} /></label>
      <div class="row">
        ${$(t(`inspector.width`),n.width,t=>e.editItem(n.id,{width:Math.max(.1,t)}),{min:.1,step:.05,disabled:!e.canEdit})}
        ${$(t(`inspector.depth`),n.depth,t=>e.editItem(n.id,{depth:Math.max(.1,t)}),{min:.1,step:.05,disabled:!e.canEdit})}
      </div>
      ${$(t(`inspector.rotation`),Math.round(n.rotation*10)/10,t=>e.editItem(n.id,{rotation:(t%360+360)%360}),{step:15,disabled:!e.canEdit})}
    </section>`);let u=(n.labels??[]).filter(e=>r.includes(e.id));for(let n of u)c.push(y`<section>
      <div class="section-title">${Y(en,16)} ${t(`inspector.text_label`)}</div>
      <label class="field"><span>${t(`inspector.text`)}</span>
        <input class="text-label-input" type="text" maxlength=${200} .value=${n.text} ?disabled=${!e.canEdit}
          @change=${t=>e.editTextLabel(n.id,{text:t.target.value})} /></label>
      <div class="row">
        ${$(t(`inspector.text_size`),n.size,t=>e.editTextLabel(n.id,{size:t}),{min:In,max:5,step:.05,disabled:!e.canEdit})}
        ${$(t(`inspector.rotation`),Math.round(n.rotation*10)/10,t=>e.editTextLabel(n.id,{rotation:t}),{step:15,disabled:!e.canEdit})}
      </div>
    </section>`);return a.length&&c.push(y`<section><div class="section-title">${t(`tab.devices`)}</div>
      ${a.map(t=>Us(e,t,e.network?.devices.find(e=>e.ieee===t)))}</section>`),e.canEdit&&Yr(i,n,r)&&c.unshift(y`<section class="tight">
      <div class="kv selection-row"><span>${t(`inspector.selection`)}</span>
        <span class="btn-row">
          <button class="btn small" title=${t(`inspector.rotate_ccw`)} aria-label=${t(`inspector.rotate_ccw`)}
            @click=${()=>e.rotateSelection(-90)}>↺ 90°</button>
          <button class="btn small" title=${t(`inspector.rotate_cw`)} aria-label=${t(`inspector.rotate_cw`)}
            @click=${()=>e.rotateSelection(90)}>↻ 90°</button>
        </span></div>
    </section>`),y`${c}`}function Vs(e,t,n){let{t:r}=e,i=n.roof,a=!!i&&i.shape!==`flat`;return y`<div class="section-title">${r(`roof.title`)}</div>
    <label class="field"><span>${r(`roof.shape`)}</span>
      <select ?disabled=${!e.canEdit} @change=${r=>{let a=r.target.value;if(a===`none`)return e.editRoof(n.id,void 0);let o=i??{lowHeight:t.height,highHeight:t.height+1.5,ridgeAngleDeg:0};e.editRoof(n.id,{...o,shape:a})}}>
        ${[`none`,`flat`,`shed`,`gable`].map(e=>y`<option value=${e}
          ?selected=${(i?.shape??`none`)===e}>${r(`roof.shape_${e}`)}</option>`)}
      </select></label>
    ${i?y`<div class="row">
            ${$(r(`roof.low`),i.lowHeight,t=>e.editRoof(n.id,{...i,lowHeight:Math.max(.5,t)}),{min:.5,step:.1,disabled:!e.canEdit})}
            ${$(r(`roof.high`),i.highHeight,t=>e.editRoof(n.id,{...i,highHeight:t}),{min:i.lowHeight,step:.1,disabled:!e.canEdit||!a})}
          </div>
          ${$(r(`roof.angle`),Math.round(i.ridgeAngleDeg*10)/10,t=>e.editRoof(n.id,{...i,ridgeAngleDeg:(t%360+360)%360}),{step:15,disabled:!e.canEdit||!a})}
          <div class="kv"><span>${r(`roof.skylights`)}</span><b>${i.openings?.length??0}</b></div>
          ${(i.openings??[]).map((t,i)=>y`<div class="kv"><span>${r(`roof.skylight`)} ${i+1}</span>
            ${e.canEdit?y`<button class="btn small danger" title=${r(`action.remove`)} aria-label=${r(`action.remove`)}
                  @click=${()=>e.removeSkylight(n.id,t.id)}>${Y(Gt,16)}</button>`:S}</div>`)}
          ${e.canEdit?y`<button class="btn small ${e.activeTool===`skylight`?`primary`:``}"
                @click=${()=>e.setTool(e.activeTool===`skylight`?`select`:`skylight`)}>${r(`roof.add_skylight`)}</button>`:S}`:S}`}function Hs(e,t){let{t:n,project:r,network:i,rf:a}=e,o=i?.devices.find(e=>e.ieee===t),s=r.placements[t],c=o?.type??`Unknown`;return y`
    ${o?y`<zfp-device-detail
          .device=${o}
          .placement=${s}
          .network=${i}
          .floors=${r.floors}
          .rssi=${a?.deviceRssi[t]}
          .t=${n}
          .editable=${e.canEdit}
        ></zfp-device-detail>`:y`<p class="muted">${t} — ${n(`devices.missing`)}</p>`}
    ${s&&e.canEdit?y`<section class="tight">
          <div class="row">
            ${$(n(`inspector.height`),s.height,n=>e.editPlacement(t,{height:n}),{min:0,step:.1})}
            ${$(n(`inspector.tx`),s.txPower??NaN,n=>e.editPlacement(t,{txPower:n}),{step:1,placeholder:`${Er(r.settings,c)}`})}
          </div>
        </section>`:S}
  `}function Us(e,t,n,r){let{t:i}=e,a=ha(e.network),o=e.network?.devices.find(e=>e.ieee===a.uplink.get(t))?.name,s=!!n&&n.type!==`Coordinator`&&a.uplink.get(t)===null&&(e.network?.links.length??0)>0,c=n?.type??`Unknown`,l=xa(n,e.rf?.deviceRssi[t]),u=e.canEdit&&!!n;return y`<li
    class="dev-row ${e.selection.includes(`dev:`+t)?`selected`:``}"
    draggable=${u?`true`:`false`}
    @dragstart=${e=>{e.dataTransfer?.setData(as,t),e.dataTransfer&&(e.dataTransfer.effectAllowed=`move`)}}
    @mouseenter=${()=>e.highlight(t)}
    @mouseleave=${()=>e.highlight(null)}
    @click=${()=>e.openDevice(t)}
  >
    <span class="dev-icon" style="--c:${va[c]};--h:${ba[l]}">${Y(ya[c],18)}</span>
    <span class="dev-text">
      <span class="dev-name">${n?.name??t}</span>
      <span class="dev-sub">
        ${n?.available===!1?y`<span class="chip bad">${i(`devices.offline`)}</span>`:n?.lqi!==null&&n?.lqi!==void 0?y`<span class="lqi-dot" style="background:${Sa(n.lqi)}"></span>LQI ${n.lqi}`:i(`type.${c}`)}
        ${n?.battery!==null&&n?.battery!==void 0?y` · ${n.battery}%`:S}
        ${o?y` · ↑ ${o}`:s?y` · <span class="no-link">${i(`detail.no_link_data`)}</span>`:S}
      </span>
    </span>
    ${r??S}
  </li>`}function Ws(e){let{t,project:n,network:r,floor:i}=e,a=r?.devices??[],o=e.search.trim().toLowerCase(),s=e=>!o||e.name.toLowerCase().includes(o)||e.ieee.includes(o)||(e.model??``).toLowerCase().includes(o),c=new Set(a.map(e=>e.ieee)),l=new Set(e.displayedFloorIds),u=a.filter(e=>s(e)&&l.has(n.placements[e.ieee]?.floorId)),d=a.filter(e=>s(e)&&n.placements[e.ieee]&&!l.has(n.placements[e.ieee].floorId)),f=a.filter(e=>s(e)&&!n.placements[e.ieee]),p=Object.keys(n.placements).filter(e=>!c.has(e)&&(!o||e.includes(o)));if(!a.length)return y`<div class="empty-pane">${Y(sn,32)}<p>${t(`devices.none`)}</p></div>`;let m=(e,t,n=S)=>t.length?y`<section><div class="section-title">${e} <span class="count">${t.length}</span></div>${n}
          <ul class="dev-list">${t}</ul></section>`:S,ee=e=>{let t=n.floors.find(t=>t.id===e);if(!t)return``;let r=n.buildings.length>1?n.buildings.find(e=>e.id===t.buildingId):void 0;return r?`${r.name} · ${t.name}`:t.name};return y`
    <div class="search">
      ${Y(sn,18)}
      <input type="search" placeholder=${t(`devices.search`)} .value=${e.search}
        @input=${t=>e.setSearch(t.target.value)} />
    </div>
    ${m(t(`devices.unplaced`),f.map(n=>Us(e,n.ieee,n,e.canEdit&&(i||e.site)?y`<button class="btn small" @click=${t=>{t.stopPropagation(),e.startPlacing(n.ieee)}}>${t(`action.place`)}</button>`:void 0)),e.canEdit?y`<p class="hint">${t(`devices.drag_hint`)}</p>`:e.canSwitchToEdit?y`<p class="hint">${t(`hint.switch_to_edit`)}</p>`:S)}
    ${m(t(`devices.placed`),u.map(t=>Us(e,t.ieee,t)))}
    ${m(t(`devices.other_floor`),d.map(t=>Us(e,t.ieee,t,y`<span class="chip">${ee(n.placements[t.ieee].floorId)}</span>`)))}
    ${m(t(`devices.missing`),p.map(n=>Us(e,n,void 0,e.canEdit?y`<button class="icon-btn" title=${t(`action.remove`)} @click=${t=>{t.stopPropagation(),e.unplace(n)}}>${Y(Gt,18)}</button>`:void 0)))}
    ${!f.length&&a.length&&!o?y`<p class="hint ok">${t(`devices.all_placed`)}</p>`:S}
  `}function Gs(e){let{t,rf:n,project:r,network:i}=e,a=n?.calibration,o=new Map((i?.devices??[]).map(e=>[e.ieee,e])),s=Object.entries(n?.deviceRssi??{}).filter(([e,t])=>wa(t)&&o.has(e)&&o.get(e).type!==`Coordinator`).sort((e,t)=>e[1]-t[1]),c=(i?.links??[]).filter(e=>e.lqi!==null&&e.lqi<60&&r.placements[e.a]&&r.placements[e.b]).sort((e,t)=>(e.lqi??0)-(t.lqi??0)).slice(0,8),l=(n?.suggestions??[]).filter(t=>e.displayedFloorIds.includes(t.floorId)),u=Object.keys(r.placements).some(e=>{let t=o.get(e)?.type;return t===`Coordinator`||t===`Router`});return y`
    <section>
      <div class="section-title">${t(`coverage.legend`)}</div>
      <div class="legend">
        ${sa.map(e=>y`<div><span class="sw" style="background:${e.color}"></span>${t(`band.${e.id}`)}
            <span class="muted">${Number.isFinite(e.min)?`≥ ${e.min}`:`< -95`} dBm</span></div>`)}
      </div>
      ${u?S:y`<p class="hint">${t(`coverage.need_coordinator`)}</p>`}
    </section>

    <section>
      <div class="section-title">${t(`coverage.suggestions`)}</div>
      ${l.length?y`<ul class="sugg-list">
            ${l.map((n,r)=>y`<li @click=${()=>e.locateSuggestion(r)}>
                <span class="num">${r+1}</span>
                <span class="dev-text">
                  <span class="dev-name">${t(`coverage.suggestion`)}</span>
                  <span class="dev-sub">${t(`coverage.gain`,{area:Math.round(n.gainArea)})}${n.fixedDevices.length?y` · ${t(`coverage.fixes`,{n:n.fixedDevices.length})}`:S}</span>
                </span>
              </li>`)}
          </ul>`:y`<p class="hint ${u?`ok`:``}">${Y(on,16)} ${u?t(`coverage.no_suggestions`):`—`}</p>`}
    </section>

    <section>
      <div class="section-title">${t(`coverage.weak_devices`)}</div>
      ${s.length?y`<ul class="dev-list">${s.map(([t,n])=>Us(e,t,o.get(t),y`<span class="chip warn">${n} dBm</span>`))}</ul>`:y`<p class="hint ok">${t(`coverage.none_weak`)}</p>`}
    </section>

    <section>
      <div class="section-title">${t(`coverage.weak_links`)}</div>
      ${c.length?y`<ul class="link-list">${c.map(t=>y`<li @mouseenter=${()=>e.highlight(t.a)} @mouseleave=${()=>e.highlight(null)}>
              <span>${o.get(t.a)?.name??t.a}</span><span class="muted">↔</span><span>${o.get(t.b)?.name??t.b}</span>
              <span class="lqi" style="background:${Sa(t.lqi)}">${t.lqi}</span>
            </li>`)}</ul>`:y`<p class="hint ok">${t(`coverage.none_weak`)}</p>`}
    </section>

    <section>
      <div class="section-title">${t(`coverage.calibration`)}</div>
      <label class="toggle">
        <input type="checkbox" .checked=${r.settings.autoCalibrate} ?disabled=${!e.canEdit}
          @change=${t=>e.editSettings({autoCalibrate:t.target.checked})} />
        ${t(`coverage.auto_calibrate`)}
      </label>
      ${a?.applied?y`<p class="hint ok">${t(`coverage.calibrated`,{n:a.samples})}</p>
            <div class="kv"><span>${t(`coverage.exponent`)}</span><b>${a.exponent}</b></div>
            <div class="kv"><span>${t(`coverage.offset`)}</span><b>${a.offsetDb>0?`+`:``}${a.offsetDb} dB</b></div>
            <div class="kv"><span>${t(`coverage.rmse`)}</span><b>± ${a.rmse} dB</b></div>`:y`<p class="hint">${t(`coverage.not_calibrated`)}</p>`}
    </section>
  `}function Ks(e){let{t,floor:n,project:r}=e;if(!n)return y``;let i=n.background,a=!e.canEdit;return y`
    ${e.building?Js(e,e.building):S}
    <section>
      <div class="section-title">${t(`floor.settings`)}</div>
      <label class="field"><span>${t(`floor.name`)}</span>
        <input type="text" .value=${n.name} ?disabled=${a}
          @change=${t=>e.editFloor({name:t.target.value||n.name})} /></label>
      <div class="row">
        ${$(t(`floor.level`),n.level,t=>e.editFloor({level:Math.round(t)}),{step:1,disabled:a})}
        ${$(t(`floor.elevation`),n.elevation,t=>e.editFloor({elevation:t}),{step:.1,disabled:a})}
      </div>
      <div class="row">
        ${$(t(`floor.height`),n.height,t=>e.editFloor({height:t}),{min:1,step:.1,disabled:a})}
        <label class="field"><span>${t(`floor.slab`)}</span>
          ${zs(t,r.settings,n.slab,Jn,t=>e.editFloor({slab:t}),a)}</label>
      </div>
    </section>

    <section>
      <div class="section-title">${t(`floor.background`)}</div>
      ${i?y`
            <label class="toggle"><input type="checkbox" .checked=${i.visible} ?disabled=${a}
              @change=${t=>e.editFloor({background:{...i,visible:t.target.checked}})} />
              ${t(`floor.visible`)}</label>
            <label class="field"><span>${t(`floor.opacity`)} · ${Math.round(i.opacity*100)}%</span>
              <input type="range" min="0.05" max="1" step="0.05" .value=${String(i.opacity)} ?disabled=${a}
                @change=${t=>e.editFloor({background:{...i,opacity:parseFloat(t.target.value)}})} /></label>
            <p class="hint">${t(`floor.scale_hint`)}</p>
            ${e.canEdit?y`<div class="btn-row">
                  <button class="btn small ${e.activeTool===`calibrate`?`primary`:``}" @click=${()=>e.setTool(`calibrate`)}>
                    ${Y(bn,16)} ${t(`action.calibrate_image`)}</button>
                  <button class="btn small ${e.activeTool===`image`?`primary`:``}"
                    @click=${()=>e.setTool(e.activeTool===`image`?`select`:`image`)}>
                    ${Y(rn,16)} ${t(`layers.background`)} ↔</button>
                  <button class="btn small ${e.activeTool===`crop`?`primary`:``}"
                    @click=${()=>e.setTool(e.activeTool===`crop`?`select`:`crop`)}>
                    ${Y(Vt,16)} ${t(`action.crop_image`)}</button>
                  <button class="btn small" @click=${e.uploadImage}>${t(`action.replace_image`)}</button>
                  <button class="btn small danger" @click=${e.removeImage}>${t(`action.remove`)}</button>
                </div>`:S}`:y`<p class="hint">${t(`floor.no_background`)}</p>
            ${e.canEdit?y`<button class="btn" @click=${e.uploadImage}>${Y(Bt,18)} ${t(`action.upload_image`)}</button>`:S}`}
    </section>

    <section>
      <div class="section-title">${t(`floor.ghost`)}</div>
      <label class="field"><span>${t(`floor.ghost_hint`)}</span>
        <select ?disabled=${a}
          @change=${t=>e.setGhostFloor(t.target.value||void 0)}>
          <option value="" ?selected=${!n.ghostFloorId}>${t(`floor.ghost_none`)}</option>
          ${r.buildings.map(e=>{let t=r.floors.filter(t=>t.id!==n.id&&t.buildingId===e.id);return t.length?y`<optgroup label=${e.name}>
              ${t.map(e=>y`<option value=${e.id} ?selected=${n.ghostFloorId===e.id}>${e.name} (${e.level})</option>`)}
            </optgroup>`:S})}
        </select>
      </label>
    </section>

    ${e.canEdit?y`<section class="btn-row">
          <button class="btn small" @click=${e.duplicateFloor}>${t(`action.duplicate`)}</button>
          <button class="btn small danger" @click=${e.deleteFloor}>${Y(Gt,16)} ${t(`action.delete`)}</button>
        </section>`:S}
  `}function qs(e,t){return y`<div class="swatches" role="radiogroup" aria-label=${e.t(`building.color`)}>
    ${zr.map(n=>y`<button role="radio" aria-checked=${n===t.color} class="swatch ${n===t.color?`on`:``}"
        style="background:${n}" ?disabled=${!e.canEdit}
        @click=${()=>e.editBuilding(t.id,{color:n})}></button>`)}
  </div>`}function Js(e,t){let{t:n}=e,r=!e.canEdit;return y`<section>
    <div class="section-title">${n(`building.section`)}</div>
    <label class="field"><span>${n(`building.name`)}</span>
      <input type="text" .value=${t.name} ?disabled=${r}
        @change=${n=>e.editBuilding(t.id,{name:n.target.value||t.name})} /></label>
    <div class="field"><span>${n(`building.color`)}</span>${qs(e,t)}</div>
    ${e.canEdit&&e.project.buildings.length>1?y`<button class="btn small danger" @click=${()=>e.deleteBuilding(t.id)}>
          ${Y(Gt,16)} ${n(`building.delete`)}</button>`:S}
  </section>`}function Ys(e){let{t,project:n}=e;return y`
    <p class="hint">${t(`site.hint`)}</p>
    <ul class="building-list">
      ${n.buildings.map(r=>{let i=U(n,r.id);return y`<li class="building-card ${r.visible?``:`hidden`}" style="--b:${r.color}">
          <div class="b-head">
            <span class="b-swatch"></span>
            <span class="dev-text">
              <span class="dev-name">${r.name}</span>
              <span class="dev-sub">${i.length===1?t(`building.floor_one`):t(`building.floors`,{n:i.length})}</span>
            </span>
            <label class="toggle" title=${r.visible?t(`site.hide`):t(`site.show`)}>
              <input type="checkbox" .checked=${r.visible} ?disabled=${!e.canEdit&&!e.canSwitchToEdit}
                @change=${t=>e.editBuilding(r.id,{visible:t.target.checked})} />
            </label>
            <button class="btn small" @click=${()=>e.openBuilding(r.id)}>${t(`site.open`)}</button>
          </div>
          ${e.canEdit?y`<div class="row">
                  ${$(`X (m)`,r.x,t=>e.editBuilding(r.id,{x:t}),{step:.5})}
                  ${$(`Y (m)`,r.y,t=>e.editBuilding(r.id,{y:t}),{step:.5})}
                </div>
                ${qs(e,r)}`:S}
        </li>`})}
    </ul>
    ${e.canEdit?y`<button class="btn" @click=${e.addBuilding}>${Y(hn,18)} ${t(`building.add`)}</button>`:S}
  `}var Xs=[.05,.1,.25,.5],Zs=`zigbee-floorplan:prefs`;function Qs(){try{return JSON.parse(localStorage.getItem(Zs)??`{}`)}catch{return{}}}function $s(e){try{localStorage.setItem(Zs,JSON.stringify(e))}catch{}}var ec=class extends C{static{this.properties={hass:{attribute:!1},narrow:{type:Boolean},_floorId:{state:!0},_mode:{state:!0},_tool:{state:!0},_layers:{state:!0},_linkMode:{state:!0},_selection:{state:!0},_placing:{state:!0},_tab:{state:!0},_drawer:{state:!0},_rf:{state:!0},_imageUrls:{state:!0},_site:{state:!0},_buildingId:{state:!0},_level:{state:!0},_buildingMenu:{state:!0},_wallMaterial:{state:!0},_wallThickness:{state:!0},_wallHeight:{state:!0},_itemType:{state:!0},_gridSize:{state:!0},_snapGrid:{state:!0},_snapObjects:{state:!0},_highlight:{state:!0},_search:{state:!0},_menu:{state:!0},_layersOpen:{state:!0},_unlinkedDismissed:{state:!0},_tick:{state:!0}}}constructor(){super(),this.imagesRequested=/* @__PURE__ */ new Set,this.siteViewObj=null,this.onVisibility=()=>{document.visibilityState===`hidden`?this.ctrl?.flush():this.ctrl?.refreshInfo()},this.onConnectionStatus=e=>{e.detail===`connected`&&this.ctrl?.refreshInfo()},this.edit=e=>{this.ctrl?.apply(e)},this.onTextPlaced=async()=>{this.setTool(`select`),this._tab=`inspector`,this._drawer=!0,await this.updateComplete;let e=this.renderRoot.querySelector(`input.text-label-input`);e?.focus(),e?.select()},this.onKeyDown=e=>{if(!this.isConnected||!this.offsetParent)return;let t=e.composedPath();if(t.some(e=>e instanceof HTMLElement&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName))||t.some(e=>e instanceof HTMLElement&&e.tagName===`DIALOG`))return;let n=e.ctrlKey||e.metaKey,r=e.key.toLowerCase(),i=this.canEdit;if(n&&r===`z`&&i){e.preventDefault(),e.shiftKey?this.ctrl?.redo():this.ctrl?.undo();return}if(n&&r===`y`&&i){e.preventDefault(),this.ctrl?.redo();return}if(this.canvas?.handleKey(e)){e.preventDefault();return}if(n||e.altKey)return;let a={v:`select`,w:`wall`,r:`room`,d:`door`,i:`item`,t:`text`,m:`measure`,h:`pan`,c:`calibrate`};if(i&&a[r]){if(r===`c`&&!H(this.project,this._floorId)?.background)return;this.setTool(a[r])}else r===`f`?this.canvas?.fit():r===`+`||r===`=`?this.canvas?.zoomBy(1.25):r===`-`?this.canvas?.zoomBy(.8):r===`escape`&&this._tool!==`select`&&i&&this.setTool(`select`)};let e=Qs();this.narrow=!1,this._floorId=e.view?.floorId??null,this._buildingId=e.view?.buildingId??null,this._site=e.view?.site??!1,this._level=e.view?.level??0,this._buildingMenu=!1,this._mode=e.mode??`view`,this._tool=`select`,this._layers=Qn(e.layers),this._linkMode=e.linkMode??`tree`,this._selection=[],this._placing=null,this._tab=`devices`,this._drawer=!0,this._rf=null,this._imageUrls={},this._wallMaterial=e.wallMaterial??`brick`,this._wallThickness=e.wallThickness??.15,this._wallHeight=gt(e.wallHeight,1/0),this._itemType=`chair`,this._gridSize=e.gridSize??.25;let t=so(e);this._snapGrid=t.snapGrid,this._snapObjects=t.snapObjects,this._highlight=null,this._search=``,this._menu=!1,this._layersOpen=!1,this._unlinkedDismissed=Fs(),this._tick=0}get t(){return _s(this.hass?.locale?.language??this.hass?.language)}get project(){return this.ctrl.project}get canEdit(){return!!this.ctrl?.canEdit&&this._mode===`edit`}connectedCallback(){super.connectedCallback(),window.addEventListener(`keydown`,this.onKeyDown),document.addEventListener(`visibilitychange`,this.onVisibility),window.addEventListener(`connection-status`,this.onConnectionStatus),this.hass&&this.attachController()}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener(`keydown`,this.onKeyDown),document.removeEventListener(`visibilitychange`,this.onVisibility),window.removeEventListener(`connection-status`,this.onConnectionStatus),this.ctrl?.flush(),this.detach?.(),this.unNotice?.(),this.detach=void 0,this.rfClient?.dispose(),this.rfClient=void 0}attachController(){this.detach||(this.ctrl=xs.for(this.hass),this.detach=this.ctrl.attach(()=>this.onControllerChange()),this.unNotice=this.ctrl.onNotice(e=>this.onNotice(e)),this.rfClient=new Ts(e=>this._rf=e),this.onControllerChange())}firstUpdated(){!this.narrow&&this.getBoundingClientRect().width<1100&&(this._drawer=!1)}willUpdate(e){e.has(`hass`)&&this.hass&&(this.detach?this.ctrl?.setHass(this.hass):this.attachController()),e.has(`narrow`)&&this.narrow&&!e.get(`narrow`)&&(this._drawer=!1)}onControllerChange(){let e=this.ctrl,t=e.project;if(e.ready){t.buildings.find(e=>e.id===this._buildingId)||(this._buildingId=H(t,this._floorId)?.buildingId??t.buildings[0]?.id??null);let e=U(t,this._buildingId);if(e.find(e=>e.id===this._floorId)||(this._floorId=e[0]?.id??null),this._site){let e=Zr(t);t.buildings.length?e.length&&!e.includes(this._level)&&(this._level=e[0]):this._site=!1}}e.info&&!e.info.is_admin&&this._mode===`edit`&&(this._mode=`view`);let n=/* @__PURE__ */ new Set([...H(e.project,this._floorId)?.walls.map(e=>e.id)??[],...H(e.project,this._floorId)?.rooms.map(e=>e.id)??[],...H(e.project,this._floorId)?.items?.map(e=>e.id)??[],...H(e.project,this._floorId)?.labels?.map(e=>e.id)??[],...Object.keys(e.project.placements).map(e=>z+e),...e.network?.devices.map(e=>`dev:`+e.ieee)??[]]);this._selection.some(e=>!n.has(e))&&(this._selection=this._selection.filter(e=>n.has(e))),this.requestRf(),this.resolveImages(),this._tick++}displayedFloorIds(){return this.ctrl?.ready?this._site?Xr(this.project,this._level).map(e=>e.id):this._floorId?[this._floorId]:[]:[]}get siteView(){return this._site?(this.siteViewObj?.level!==this._level&&(this.siteViewObj={level:this._level}),this.siteViewObj):this.siteViewObj=null}requestRf(){let e=this.ctrl,t=this.displayedFloorIds();if(!e?.ready||!t.length||!this.rfClient)return;let n=e.network;this.rfClient.request({project:Oi(e.project),devices:(n?.devices??[]).map(e=>({ieee:e.ieee,type:e.type})),links:n?.links??[],floorIds:t,suggest:!0})}async resolveImages(){for(let e of this.displayedFloorIds()){let t=H(this.project,e)?.background?.imageId;if(t&&!this.imagesRequested.has(t)){this.imagesRequested.add(t);try{let e=await this.ctrl.api.imageUrl(t);this._imageUrls={...this._imageUrls,[t]:e}}catch{this.imagesRequested.delete(t)}}}}onNotice(e){let t=this.t,n=this.toast;n&&(e.kind===`conflict`?n.show(t(`notice.conflict`)):e.kind===`remote_update`?n.show(t(`notice.remote_update`)):e.kind===`save_error`?n.show(t(`notice.save_error`,{message:e.message}),`error`):e.kind===`scan_error`&&n.show(t(`notice.scan_error`,{message:e.message}),`error`))}get toast(){return this.renderRoot.querySelector(`zfp-toast`)}get dialog(){return this.renderRoot.querySelector(`zfp-dialog`)}get canvas(){return this.renderRoot.querySelector(`zfp-canvas`)}persistPrefs(){$s({layers:this._layers,linkMode:this._linkMode,wallMaterial:this._wallMaterial,wallThickness:this._wallThickness,wallHeight:this._wallHeight??null,gridSize:this._gridSize,snapGrid:this._snapGrid,snapObjects:this._snapObjects,mode:this._mode,view:{site:this._site,buildingId:this._buildingId,floorId:this._floorId,level:this._level}})}setFloor(e){let t=H(this.project,e);t&&(e!==this._floorId||this._site)&&(this._floorId=e,this._buildingId=t.buildingId,this._site=!1,this._selection=[],this._placing=null,(this._tool===`calibrate`||this._tool===`image`||this._tool===`crop`||this._tool===`skylight`)&&(this._tool=`select`),this._tab===`buildings`&&(this._tab=`floor`),this.afterViewChange())}setBuilding(e){this._buildingMenu=!1;let t=U(this.project,e).find(e=>e.level===H(this.project,this._floorId)?.level)??U(this.project,e)[0];this._buildingId=e,t?this.setFloor(t.id):(this._site=!1,this._floorId=null,this.afterViewChange())}setSite(e){this._buildingMenu=!1;let t=Zr(this.project),n=e??H(this.project,this._floorId)?.level??this._level;this._level=t.includes(n)?n:t[0]??0,this._site=!0,this._selection=[],this._placing=null,this._tool=`select`,this._tab===`floor`&&(this._tab=`buildings`),this.afterViewChange()}afterViewChange(){this.persistPrefs(),this.requestRf(),this.resolveImages()}async addBuilding(){this._buildingMenu=!1;let e=this.t,t=this.project.buildings.length+1,n=``;this.edit(r=>{let i=Qr(r,e(`building.default_name`,{n:t})),a=ri(i.project,e(`floor.ground`),i.buildingId);return n=a.floorId,a.project}),n&&this.startDrawing(n)}startDrawing(e){this.setFloor(e),this._mode=`edit`,this._tool=`wall`,this._tab=`floor`,this._drawer=!this.narrow,this.persistPrefs()}async deleteBuilding(e){let t=Ur(this.project,e);if(!t)return;let n=this.t;await this.dialog.confirm({title:n(`action.delete`),message:n(`building.delete_confirm`,{name:t.name}),confirmText:n(`action.delete`),cancelText:n(`action.cancel`),danger:!0})&&this.edit(t=>ni(t,e))}setMode(e){this._mode=e,this.persistPrefs(),this._placing=null,this._tool=`select`,e!==`view`||this._tab!==`floor`&&this._tab!==`inspector`||this.selectedDevice()||(this._tab=`devices`)}setTool(e){this._tool=e,this._placing=null}selectedDevice(){let e=this._selection.find(e=>e.startsWith(z));return e?e.slice(z.length):null}async addFloor(){let e=this.t;if(!this.project.buildings.length){await this.addBuilding();return}let t=this._buildingId??this.project.buildings[0].id,n=U(this.project,t).length,r=n===0?e(`floor.ground`):e(`floor.default_name`,{n}),i=``;this.edit(e=>{let n=ri(e,r,t);return i=n.floorId,n.project}),i&&this.startDrawing(i)}async deleteFloor(){let e=H(this.project,this._floorId);if(!e)return;let t=this.t;await this.dialog.confirm({title:t(`action.delete`),message:t(`floor.delete_confirm`,{name:e.name}),confirmText:t(`action.delete`),cancelText:t(`action.cancel`),danger:!0})&&this.edit(t=>oi(t,e.id))}duplicateFloor(){if(!this._floorId)return;let e=``;this.edit(t=>{let n=si(t,this._floorId);return e=n.floorId,n.project}),e&&this.setFloor(e)}async scan(){await this.ctrl?.scan(),this.ctrl?.network?.scan.status===`scanning`&&this.toast?.show(this.t(`notice.scan_started`))}uploadImage(){let e=document.createElement(`input`);e.type=`file`,e.accept=`image/png,image/jpeg,image/webp`,e.onchange=async()=>{let t=e.files?.[0],n=H(this.project,this._floorId);if(t&&n)try{let e=await ps(t),r=await this.ctrl.api.uploadImage(e.blob,e.name),i=n.background,a=i?i.width*i.scale/e.width:15/e.width,o=i?li(i):{x:0,y:0};this.edit(t=>ci(t,n.id,{imageId:r,width:e.width,height:e.height,x:o.x,y:o.y,scale:a,rotation:0,opacity:i?.opacity??.55,visible:!0})),this._layers={...this._layers,background:!0},this.setTool(`calibrate`),await this.updateComplete,this.canvas?.fit()}catch(e){this.toast?.show(this.t(`notice.upload_error`,{message:String(e.message??e)}),`error`)}},e.click()}async onCalibrate(e){let t=H(this.project,this._floorId),n=t?.background;if(!t||!n)return;let r=this.t,{a:i,b:a}=e.detail,o=O(i,a),s=await this.dialog.prompt({title:r(`action.calibrate_image`),label:r(`calibrate.prompt`),value:o.toFixed(2),type:`number`,min:.01,confirmText:r(`action.ok`),cancelText:r(`action.cancel`)}),c=s?parseFloat(s):NaN;if(!(c>0))return;let l=c/o;this.edit(e=>ci(e,t.id,{...n,scale:n.scale*l,x:i.x-(i.x-n.x)*l,y:i.y-(i.y-n.y)*l})),this.setTool(`select`),await this.updateComplete,this.canvas?.fit()}exportPlan(){let e=new Blob([JSON.stringify({type:`zigbee-floorplan`,...this.project},null,2)],{type:`application/json`}),t=document.createElement(`a`);t.href=URL.createObjectURL(e),t.download=`zigbee-floorplan.json`,t.click(),setTimeout(()=>URL.revokeObjectURL(t.href),1e3),this._menu=!1}importPlan(){this._menu=!1;let e=document.createElement(`input`);e.type=`file`,e.accept=`application/json,.json`,e.onchange=async()=>{let t=e.files?.[0];if(!t)return;let n=this.t;try{let e=JSON.parse(await t.text());if(!e||!Array.isArray(e.floors))throw Error(`invalid`);await this.dialog.confirm({title:n(`action.import`),message:n(`import.confirm`),confirmText:n(`action.ok`),cancelText:n(`action.cancel`)})&&this.ctrl?.replace(e)}catch{this.toast?.show(n(`import.error`),`error`)}},e.click()}isDisplayed(e){let t=this.project.placements[e];return!!t&&this.displayedFloorIds().includes(t.floorId)}openDevice(e){let t=this.project.placements[e];t&&!this.isDisplayed(e)&&this.setFloor(t.floorId),this._selection=[z+e],this._tab=`inspector`,this._drawer=!0}revealDevices(){this._layers.devices||(this._layers={...this._layers,devices:!0},this.persistPrefs())}locate(e){let t=this.project.placements[e];t&&(this.revealDevices(),this.isDisplayed(e)||this.setFloor(t.floorId),this._highlight=e,this.updateComplete.then(()=>this.canvas?.centerOnDevice(e)),setTimeout(()=>{this._highlight===e&&(this._highlight=null)},2400))}openInHa(e){history.pushState(null,``,`/config/devices/device/${e}`),window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!1}}))}render(){let e=this.ctrl,t=this.t;if(!e||!e.ready&&!e.loadError)return y`<div class="app">${this.renderHeader()}<div class="loading"><div class="spinner"></div></div></div>`;if(e.loadError)return y`<div class="app">${this.renderHeader()}
        <div class="center-msg">${Y(At,40)}<p>${t(`banner.not_loaded`)}</p><p class="muted">${e.loadError}</p></div></div>`;let n=H(this.project,this._floorId),r=this._site?this.project.buildings.length>0:!!n,i=this.canEdit&&!!n&&!this._site,a=this._drawer&&r;return y`
      <div class="app ${this.narrow?`narrow`:``}">
        ${this.renderHeader()}
        <div class="body ${a?`with-drawer`:``} ${i?`editing`:``}">
          ${i?this.renderRail():S}
          <main class="stage">
            ${r?this.renderCanvas():this.renderEmpty()}
            ${this.renderOverlays(r)}
          </main>
          ${a?this.renderDrawer():S}
        </div>
        <zfp-dialog></zfp-dialog>
      </div>
    `}renderHeader(){let e=this.t,t=this.ctrl,n=!!t?.ready,r=n?U(this.project,this._buildingId):[],i=n&&this.project.floors.length>0,a=t?.network?.scan,o=a?.status===`scanning`,s=!!t?.info?.is_admin;return y`<header class="topbar">
      ${this.narrow?y`<button class="icon-btn on-header" aria-label=${e(`action.menu`)}
            @click=${()=>this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}>
            ${Y(un)}</button>`:S}
      <div class="brand">${Y($t,22)}<span>${e(`app.title`)}</span></div>
      ${n&&this.project.buildings.length?this.renderBuildingSwitcher():S}
      <nav class="floors" role="tablist">
        ${this._site?Zr(this.project).map(t=>y`<button role="tab" class="floor-tab ${t===this._level?`active`:``}"
                aria-selected=${t===this._level} @click=${()=>this.setSite(t)}>
                ${Y(Cn,16)}<span>${e(`site.level`,{n:t})}</span></button>`):r.map(e=>y`<button role="tab" class="floor-tab ${e.id===this._floorId&&!this._site?`active`:``}"
            aria-selected=${e.id===this._floorId}
            @click=${()=>this.setFloor(e.id)}
            @dblclick=${()=>{this.canEdit&&(this._tab=`floor`,this._drawer=!0)}}>
            ${Y(Cn,16)}<span>${e.name}</span></button>`)}
        ${!this._site&&n&&(this.canEdit||s&&!i)?y`<button class="floor-tab add" @click=${()=>this.addFloor()} title=${e(`action.add_floor`)}>
              ${Y(hn,16)}${r.length?S:y`<span>${e(`action.add_floor`)}</span>`}</button>`:S}
      </nav>
      <div class="spacer"></div>
      ${t?.ready?this.renderSaveState():S}
      ${t?.ready&&s?y`<button class="btn header-btn ${o?`busy`:``}" ?disabled=${o} @click=${()=>this.scan()}
            title=${a?.last_scan?e(`scan.last`,{time:vs(e,a.last_scan)??``}):e(`scan.never`)}>
            <span class=${o?`spin`:``}>${Y(o?wn:gn,18)}</span>
            <span class="label">${e(o?`action.scanning`:`action.scan`)}</span></button>`:S}
      ${t?.ready&&s&&i?y`<div class="segmented on-header" role="radiogroup">
            <button class=${this._mode===`view`?`active`:``} @click=${()=>this.setMode(`view`)}>
              ${Y(Zt,16)}<span class="label">${e(`mode.view`)}</span></button>
            <button class=${this._mode===`edit`?`active`:``} @click=${()=>this.setMode(`edit`)}>
              ${Y(mn,16)}<span class="label">${e(`mode.edit`)}</span></button>
          </div>`:S}
      ${t?.ready?y`<div class="menu-wrap">
            <button class="icon-btn on-header" aria-label=${e(`action.more`)} @click=${()=>this._menu=!this._menu}>
              ${Y(Jt)}</button>
            ${this._menu?y`<div class="scrim" @click=${()=>this._menu=!1}></div>
                  <div class="menu" role="menu">
                    <button role="menuitem" @click=${()=>this.exportPlan()}>${Y(Yt,18)} ${e(`action.export`)}</button>
                    ${s?y`<button role="menuitem" @click=${()=>this.importPlan()}>${Y(On,18)} ${e(`action.import`)}</button>`:S}
                  </div>`:S}
          </div>`:S}
    </header>`}renderBuildingSwitcher(){let e=this.t,t=this.project,n=Ur(t,this._buildingId),r=t.buildings.length>1,i=this._site?e(`site.all`):n?.name??``;return y`<div class="menu-wrap building-switch">
      <button class="building-btn on-header" @click=${()=>this._buildingMenu=!this._buildingMenu}
        aria-haspopup="menu" aria-expanded=${this._buildingMenu}>
        ${this._site?Y(ln,18):y`<span class="b-dot" style="background:${n?.color??`currentColor`}"></span>`}
        <span class="label">${i}</span>${Y(Lt,16)}
      </button>
      ${this._buildingMenu?y`<div class="scrim" @click=${()=>this._buildingMenu=!1}></div>
            <div class="menu building-menu" role="menu">
              ${r?y`<button role="menuitem" class=${this._site?`current`:``} @click=${()=>this.setSite()}>
                    ${Y(ln,18)}<span class="grow">${e(`site.all`)}</span>
                    ${this._site?Y(Ft,16):S}</button>
                    <div class="menu-sep"></div>`:S}
              ${t.buildings.map(n=>y`<div class="menu-row ${!this._site&&n.id===this._buildingId?`current`:``}">
                  <button role="menuitem" class="grow-btn" @click=${()=>this.setBuilding(n.id)}>
                    <span class="b-dot" style="background:${n.color}"></span>
                    <span class="grow">${n.name}</span>
                    <span class="muted small">${U(t,n.id).length}</span>
                  </button>
                  ${r?y`<button class="icon-btn" ?disabled=${!this.ctrl?.canEdit}
                        title=${n.visible?e(`site.hide`):e(`site.show`)}
                        @click=${()=>this.edit(e=>$r(e,n.id,{visible:!n.visible}))}>
                        ${Y(n.visible?Zt:Xt,18)}</button>`:S}
                </div>`)}
              ${this.ctrl?.canEdit?y`<div class="menu-sep"></div>
                    <button role="menuitem" @click=${()=>this.addBuilding()}>
                      ${Y(hn,18)}<span class="grow">${e(`building.add`)}</span></button>`:S}
            </div>`:S}
    </div>`}renderSaveState(){let e=this.ctrl,t=this.t;if(!e.info?.is_admin)return y`<span class="chip on-header">${Y(Zt,14)} ${t(`save.readonly`)}</span>`;if(this._mode!==`edit`)return S;let[n,r]={idle:[`save.saved`,`ok`],saved:[`save.saved`,`ok`],dirty:[`save.dirty`,``],saving:[`save.saving`,``],error:[`save.error`,`bad`],conflict:[`save.conflict`,`warn`]}[e.saveState];return y`<span class="save-state ${r}">${t(n)}</span>`}renderRail(){let e=this.t,t=H(this.project,this._floorId),n=(t,n,r,i,a=!1)=>y`<button class="icon-btn ${this._tool===t&&!this._placing?`active`:``}" ?disabled=${a}
        title="${e(r)} (${i})" aria-label=${e(r)} @click=${()=>this.setTool(t)}>${Y(n)}</button>`;return y`<aside class="rail">
      ${n(`select`,Wt,`tool.select`,`V`)}
      ${n(`wall`,An,`tool.wall`,`W`)}
      ${n(`room`,kn,`tool.room`,`R`)}
      ${n(`door`,qt,`tool.door`,`D`,!t)}
      ${n(`item`,Sn,`tool.item`,`I`,!t)}
      ${n(`text`,en,`tool.text`,`T`,!t)}
      ${n(`measure`,yn,`tool.measure`,`M`)}
      ${n(`calibrate`,bn,`tool.calibrate`,`C`,!t?.background)}
      ${n(`pan`,tn,`tool.pan`,`H`)}
      <span class="rail-sep"></span>
      <button class="icon-btn" ?disabled=${!this.ctrl?.canUndo} title="${e(`action.undo`)} (Ctrl+Z)" @click=${()=>this.ctrl?.undo()}>${Y(Dn)}</button>
      <button class="icon-btn" ?disabled=${!this.ctrl?.canRedo} title="${e(`action.redo`)} (Ctrl+Shift+Z)" @click=${()=>this.ctrl?.redo()}>${Y(_n)}</button>
    </aside>`}renderCanvas(){return y`<zfp-canvas
      .project=${this.project}
      .floorId=${this._floorId}
      .network=${this.ctrl.network}
      .rf=${this._rf}
      .editable=${this.canEdit}
      .tool=${this._tool}
      .layers=${this._layers}
      .linkMode=${this._linkMode}
      .selection=${this._selection}
      .placing=${this._placing}
      .imageUrls=${this._imageUrls}
      .site=${this.siteView}
      .t=${this.t}
      .wallMaterial=${this._wallMaterial}
      .wallThickness=${this._wallThickness}
      .wallHeight=${this._wallHeight}
      .itemType=${this._itemType}
      .gridSize=${this._gridSize}
      .snapGrid=${this._snapGrid}
      .snapObjects=${this._snapObjects}
      .highlight=${this._highlight}
      .editHint=${!!this.ctrl?.canEdit&&this._mode===`view`}
      @zfp-edit-hint=${()=>this.toast?.show(this.t(`hint.switch_to_edit`))}
      @zfp-commit=${e=>this.edit(e.detail.fn)}
      @zfp-select=${e=>{this._selection=e.detail.ids,e.detail.ids.length&&this.canEdit&&(this._tab=`inspector`)}}
      @zfp-device-click=${e=>this.openDevice(e.detail.ieee)}
      @zfp-placed=${e=>{this._placing=null,e.detail.ieee&&this.revealDevices()}}
      @zfp-text-placed=${this.onTextPlaced}
      @zfp-calibrate=${this.onCalibrate}
      @zfp-open-building=${e=>this.setBuilding(e.detail.id)}
    ></zfp-canvas>`}renderOverlays(e){let t=this.t,n=this.ctrl,r=n.network,i=Ms({network:r,isAdmin:!!n.info?.is_admin,staleBundle:ks(n.info?.frontend_hash),unlinkedDismissed:this._unlinkedDismissed,planVisible:e}),a=e?this._placing?t(`hint.place`,{name:r?.devices.find(e=>e.ieee===this._placing)?.name??``}):this.canEdit?this._site?t(`hint.site`):t(`hint.${this._tool===`image`?`pan`:this._tool}`):null:null,o=e&&this.canEdit&&!this._site&&(this._tool===`wall`||this._tool===`room`||this._tool===`select`||this._tool===`item`||this._tool===`text`||this._tool===`measure`),s=e&&this._layersOpen;return y`<div class="overlay">
      <div class="overlay-grid">
        <div class="ov-left ${s?`layers-open`:``}">
          ${e?y`<div class="ov-controls">
                  <button class="fab ${this._layersOpen?`active`:``}" aria-expanded=${this._layersOpen}
                    @click=${()=>this._layersOpen=!this._layersOpen}>
                    ${Y(an,18)}<span>${t(`layers.title`)}</span></button>
                  ${o?this.renderToolOptions():S}
                </div>
                ${s?this.renderLayers():S}`:S}
        </div>
        <div class="ov-notices" role="status">
          ${T(i,e=>e.id,e=>this.renderNotice(e))}
        </div>
        <div class="ov-right">
          ${e&&!this._drawer?y`<button class="fab drawer-toggle" @click=${()=>this._drawer=!0}>
                ${Y(Kt,18)}<span>${t(`tab.devices`)}</span></button>`:S}
        </div>
        <div class="ov-scale" aria-hidden="true"></div>
        <div class="ov-messages">
          <zfp-toast></zfp-toast>
          ${a&&!this.narrow?y`<div class="hint-pill">${a}</div>`:S}
        </div>
        <div class="ov-zoom">
          ${e?y`<div class="zoom">
                <button class="icon-btn" title=${t(`action.zoom_in`)} @click=${()=>this.canvas?.zoomBy(1.3)}>${Y(hn)}</button>
                <button class="icon-btn" title=${t(`action.zoom_out`)} @click=${()=>this.canvas?.zoomBy(1/1.3)}>${Y(dn)}</button>
                <button class="icon-btn" title="${t(`action.fit`)} (F)" @click=${()=>this.canvas?.fit()}>${Y(Qt)}</button>
              </div>`:S}
        </div>
      </div>
    </div>`}renderNotice(e){let t=this.t,n=this.ctrl,r=n.info?.is_admin?y`<button class="btn small primary" @click=${()=>this.scan()}>${t(`action.scan`)}</button>`:S;switch(e.id){case`update`:return y`<div class="banner accent">${Y(wn,18)}<span class="text">${t(`banner.update`)}</span>
          <button class="btn small primary" @click=${()=>location.reload()}>${t(`action.reload`)}</button></div>`;case`no_data`:return y`<div class="banner warn">${Y(At,18)}
          <span class="text">${t(`banner.no_data`,{topic:n.info?.base_topic??`zigbee2mqtt`})}</span></div>`;case`bridge_offline`:return y`<div class="banner bad">${Y(At,18)}<span class="text">${t(`banner.bridge_offline`)}</span></div>`;case`scan_hint`:return y`<div class="banner">${Y(gn,18)}<span class="text">${t(`banner.scan_hint`)}</span>${r}</div>`;case`unlinked`:return y`<div class="banner warn">${Y(At,18)}
          <span class="text">${e.count===1?t(`banner.unlinked_one`):t(`banner.unlinked`,{n:e.count??0})}</span>
          ${r}
          <button class="icon-btn dismiss" title=${t(`banner.dismiss`)} aria-label=${t(`banner.dismiss`)}
            @click=${()=>this.dismissUnlinked()}>${Y(zt,16)}</button></div>`}}dismissUnlinked(){this._unlinkedDismissed=!0,Is()}renderLayers(){let e=this.t,t=(t,n,r=!1)=>y`<label class="layer-row ${r?`disabled`:``}"><span>${e(n)}</span>
        <input type="checkbox" .checked=${this._layers[t]} ?disabled=${r} @change=${e=>{this._layers={...this._layers,[t]:e.target.checked},this.persistPrefs()}} /></label>`;return y`<div class="popover">
      ${t(`heatmap`,`layers.heatmap`)}
      ${t(`devices`,`layers.devices`)}
      ${t(`links`,`layers.links`,!this._layers.devices)}
      ${t(`suggestions`,`layers.suggestions`,!this._layers.devices)}
      ${t(`labels`,`layers.labels`)}
      ${t(`measurements`,`layers.measurements`)}
      ${t(`background`,`layers.background`)}
      ${t(`ghost`,`layers.ghost_floor`)}
      ${t(`roof`,`layers.roof`)}
      <div class="segmented full">
        <button class=${this._linkMode===`tree`?`active`:``} @click=${()=>{this._linkMode=`tree`,this.persistPrefs()}}>${e(`links.tree`)}</button>
        <button class=${this._linkMode===`all`?`active`:``} @click=${()=>{this._linkMode=`all`,this.persistPrefs()}}>${e(`links.all`)}</button>
      </div>
    </div>`}renderToolOptions(){let e=this.t,t=this.project.settings;return y`<div class="tool-options">
      ${this._tool===`wall`?y`<select title=${e(`inspector.material`)} @change=${e=>{this._wallMaterial=e.target.value,this.persistPrefs()}}>
              ${qn.map(n=>y`<option value=${n.id} ?selected=${n.id===this._wallMaterial}>
                ${e(`material.${n.id}`)} · ${Yn(t,n.id)} dB</option>`)}
            </select>
            <select title=${e(`inspector.thickness`)} @change=${e=>{this._wallThickness=parseFloat(e.target.value),this.persistPrefs()}}>
              ${[.08,.1,.15,.2,.25,.3,.4].map(e=>y`<option value=${e} ?selected=${e===this._wallThickness}>${e*100} cm</option>`)}
            </select>
            <input class="tool-num" type="number" min="0.1" max="20" step="0.1"
              title=${e(`inspector.wall_height`)} aria-label=${e(`inspector.wall_height`)}
              placeholder=${e(`inspector.wall_full`)}
              .value=${this._wallHeight===void 0?``:String(this._wallHeight)}
              @change=${e=>{let t=e.target,n=t.value.trim();this._wallHeight=n===``?void 0:gt(parseFloat(n),1/0),t.value=this._wallHeight===void 0?``:String(this._wallHeight),this.persistPrefs()}} />`:S}
      ${this._tool===`item`?y`<div class="item-palette">
            ${Mn.map(t=>y`<button class="icon-btn ${this._itemType===t?`active`:``}"
              title=${e(`item.${t}`)} aria-label=${e(`item.${t}`)}
              @click=${()=>this._itemType=t}>${Y(F[t].icon,20)}</button>`)}
          </div>`:S}
      <button class="snap-toggle ${this._snapGrid?`active`:``}" aria-pressed=${this._snapGrid?`true`:`false`}
        title=${e(`snap.grid_title`)} @click=${()=>{this._snapGrid=!this._snapGrid,this.persistPrefs()}}>${e(`snap.grid`)}</button>
      <button class="snap-toggle ${this._snapObjects?`active`:``}" aria-pressed=${this._snapObjects?`true`:`false`}
        title=${e(`snap.objects_title`)} @click=${()=>{this._snapObjects=!this._snapObjects,this.persistPrefs()}}>${e(`snap.objects`)}</button>
      <select title=${e(`snap.grid_size`)} @change=${e=>{this._gridSize=parseFloat(e.target.value),this.persistPrefs()}}>
        ${Xs.map(e=>y`<option value=${e} ?selected=${e===this._gridSize}># ${e*100} cm</option>`)}
      </select>
    </div>`}renderEmpty(){let e=this.t,t=!!this.ctrl?.info?.is_admin;return y`<div class="empty">
      <div class="empty-card">
        <div class="empty-art">${Y($t,56)}</div>
        <h2>${e(`empty.title`)}</h2>
        <p>${e(t?`empty.body`:`empty.readonly`)}</p>
        ${t?y`<button class="btn primary big" @click=${()=>this.addFloor()}>${Y(hn,18)}
              ${this.project.buildings.length?e(`action.add_floor`):e(`empty.cta`)}</button>`:S}
      </div>
    </div>`}paneContext(){let e=H(this.project,this._floorId),t=this._floorId;return{t:this.t,project:this.project,floor:e,network:this.ctrl.network,rf:this._rf,selection:this._selection,canEdit:this.canEdit,canSwitchToEdit:!!this.ctrl?.canEdit&&this._mode===`view`,site:this._site,displayedFloorIds:this.displayedFloorIds(),building:Ur(this.project,e?.buildingId??this._buildingId),editBuilding:(e,t)=>this.edit(n=>$r(n,e,t)),deleteBuilding:e=>void this.deleteBuilding(e),openBuilding:e=>this.setBuilding(e),addBuilding:()=>void this.addBuilding(),search:this._search,activeTool:this._tool,edit:this.edit,editWalls:(e,n)=>this.edit(r=>fi(r,t,e,n)),setWallLength:(e,n)=>this.edit(r=>Ui(r,t,e,n)),editOpening:(e,n,r)=>this.edit(i=>gi(i,t,e,n,r)),removeOpening:(e,n)=>this.edit(r=>vi(r,t,e,n)),editRoom:(e,n)=>this.edit(r=>bi(r,t,e,n)),editRoof:(e,n)=>this.edit(r=>Ti(r,t,e,n)),removeSkylight:(e,n)=>this.edit(r=>Di(r,t,e,n)),editItem:(e,n)=>this.edit(r=>Ai(r,t,e,n)),rotateSelection:e=>this.edit(n=>Bi(n,t,this._selection,e)),editTextLabel:(e,n)=>this.edit(r=>Mi(r,t,e,n)),editPlacement:(e,t)=>this.edit(n=>Gi(n,e,t)),editFloor:e=>this.edit(n=>ii(n,t,e)),setGhostFloor:e=>this.edit(n=>ai(n,t,e)),editSettings:e=>this.edit(t=>qi(t,e)),setSearch:e=>this._search=e,openDevice:e=>this.openDevice(e),startPlacing:e=>{this._placing=e,this.revealDevices(),this.narrow&&(this._drawer=!1)},unplace:e=>this.edit(t=>Ki(t,e)),highlight:e=>this._highlight=e,locateSuggestion:e=>{let t=this.displayedFloorIds(),n=(this._rf?.suggestions??[]).filter(e=>t.includes(e.floorId))[e];n&&this.canvas?.centerOnSite(n.pos)},uploadImage:()=>this.uploadImage(),removeImage:()=>this.edit(e=>ci(e,t,void 0)),setTool:e=>this.setTool(e),deleteFloor:()=>void this.deleteFloor(),duplicateFloor:()=>this.duplicateFloor()}}renderDrawer(){let e=this.t,t=this.paneContext(),n=[[`inspector`,`tab.inspector`,En],[`devices`,`tab.devices`,Kt],[`coverage`,`tab.coverage`,xn]];this._site?n.push([`buildings`,`tab.buildings`,fn]):this.canEdit&&n.push([`floor`,`tab.floor`,Cn]);let r=n.some(([e])=>e===this._tab)?this._tab:`devices`;return y`<aside class="drawer"
      @zfp-locate=${e=>this.locate(e.detail.ieee)}
      @zfp-place=${e=>{this._placing=e.detail.ieee,this.revealDevices()}}
      @zfp-unplace=${e=>{this.edit(t=>Ki(t,e.detail.ieee)),this._selection=[]}}
      @zfp-open-ha=${e=>this.openInHa(e.detail.id)}
      @zfp-open-device=${e=>this.openDevice(e.detail.ieee)}
      @zfp-highlight=${e=>this._highlight=e.detail.ieee}>
      <div class="drawer-tabs" role="tablist">
        ${n.map(([t,n,i])=>y`<button role="tab" class=${r===t?`active`:``} aria-selected=${r===t}
          @click=${()=>this._tab=t}>${Y(i,18)}<span>${e(n)}</span></button>`)}
        <button class="icon-btn close" aria-label=${e(`action.close`)} @click=${()=>this._drawer=!1}>${Y(Rt)}</button>
      </div>
      <div class="drawer-body">
        ${r===`inspector`?Bs(t):S}
        ${r===`devices`?Ws(t):S}
        ${r===`coverage`?Gs(t):S}
        ${r===`floor`?Ks(t):S}
        ${r===`buildings`?Ys(t):S}
      </div>
    </aside>`}static{this.styles=[Ja,Ya,js,o`
      :host {
        display: block;
        /* HA's panel container only wraps content, so size to the viewport */
        height: 100vh;
        height: 100dvh;
        background: var(--zfp-bg);
      }
      .app {
        display: grid;
        grid-template-rows: auto 1fr;
        height: 100%;
        position: relative;
        overflow: hidden;
        container: zfp-app / inline-size;
      }
      /* medium widths: the drawer floats over the plan instead of squeezing it */
      @container zfp-app (max-width: 1100px) {
        .app:not(.narrow) .body.with-drawer {
          grid-template-columns: 1fr;
        }
        .app:not(.narrow) .body.editing.with-drawer {
          grid-template-columns: 60px 1fr;
        }
        .app:not(.narrow) .drawer {
          position: absolute;
          top: 8px;
          right: 8px;
          bottom: 8px;
          width: min(340px, calc(100% - 84px));
          border: 1px solid var(--zfp-divider);
          border-radius: 16px;
          box-shadow: var(--zfp-shadow-lg);
          z-index: 8;
          overflow: hidden;
        }
        /* the drawer floats over the plan's right side: keep the overlay (zoom, toggle, messages) beside it */
        .app:not(.narrow) .body.with-drawer .overlay {
          right: min(348px, calc(100% - 160px));
        }
      }
      .topbar {
        display: flex;
        align-items: center;
        gap: 10px;
        height: var(--header-height, 56px);
        padding: 0 12px 0 16px;
        background: var(--app-header-background-color, var(--zfp-surface));
        color: var(--app-header-text-color, var(--zfp-text));
        border-bottom: var(--app-header-border-bottom, 1px solid var(--zfp-divider));
        box-sizing: border-box;
        min-width: 0;
      }
      .narrow .topbar {
        padding-left: 4px;
        flex-wrap: wrap;
        height: auto;
        min-height: var(--header-height, 56px);
        row-gap: 0;
      }
      .narrow .brand {
        min-height: 56px;
      }
      .narrow .floors {
        order: 10;
        flex-basis: 100%;
        margin: 0 0 8px;
        min-height: 0;
        padding: 0 8px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 20px;
        font-weight: 400;
        white-space: nowrap;
      }
      .narrow .brand span,
      .narrow .label {
        display: none;
      }
      .on-header {
        color: inherit;
      }
      .icon-btn.on-header:hover {
        background: color-mix(in srgb, currentColor 12%, transparent);
        color: inherit;
      }
      .floors {
        display: flex;
        gap: 4px;
        overflow-x: auto;
        scrollbar-width: none;
        margin-left: 12px;
        min-width: 0;
      }
      .floor-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 14px;
        border-radius: 17px;
        border: none;
        background: transparent;
        color: inherit;
        opacity: 0.75;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        transition: background 0.15s, opacity 0.15s;
      }
      .floor-tab:hover {
        opacity: 1;
        background: color-mix(in srgb, currentColor 10%, transparent);
      }
      .floor-tab.active {
        opacity: 1;
        background: color-mix(in srgb, currentColor 16%, transparent);
      }
      .floor-tab.add {
        padding: 0 10px;
      }
      .spacer {
        flex: 1;
      }
      .header-btn {
        background: color-mix(in srgb, currentColor 10%, transparent);
        border-color: transparent;
        color: inherit;
      }
      .header-btn:hover {
        background: color-mix(in srgb, currentColor 18%, transparent);
      }
      .segmented.on-header {
        background: color-mix(in srgb, currentColor 12%, transparent);
      }
      .segmented.on-header button {
        color: inherit;
        opacity: 0.8;
      }
      .segmented.on-header button.active {
        opacity: 1;
        background: var(--zfp-surface);
        color: var(--zfp-text);
      }
      .spin {
        display: inline-flex;
        animation: spin 1s linear infinite;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      .save-state {
        font-size: 12px;
        font-weight: 500;
        opacity: 0.8;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .save-state::before {
        content: "";
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: currentColor;
        opacity: 0.6;
      }
      .save-state.ok::before {
        background: var(--zfp-success);
        opacity: 1;
      }
      .save-state.bad::before {
        background: var(--zfp-error);
        opacity: 1;
      }
      .save-state.warn::before {
        background: var(--zfp-warning);
        opacity: 1;
      }
      .menu-wrap {
        position: relative;
      }
      .scrim {
        position: fixed;
        inset: 0;
        z-index: 30;
      }
      .menu {
        position: absolute;
        right: 0;
        top: 44px;
        z-index: 31;
        min-width: 220px;
        padding: 6px;
        border-radius: 14px;
        background: var(--zfp-surface);
        color: var(--zfp-text);
        box-shadow: var(--zfp-shadow-lg);
        display: grid;
        animation: drop 0.15s var(--zfp-ease);
      }
      .menu button {
        display: flex;
        align-items: center;
        gap: 10px;
        height: 40px;
        padding: 0 12px;
        border: none;
        background: none;
        border-radius: 8px;
        cursor: pointer;
        text-align: left;
        font-size: 14px;
      }
      .menu button:hover {
        background: var(--zfp-surface-2);
      }
      .building-switch {
        margin-left: 8px;
      }
      .building-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        padding: 0 10px 0 12px;
        border-radius: 18px;
        border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
        background: transparent;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        max-width: 240px;
      }
      .building-btn .label {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .building-btn:hover {
        background: color-mix(in srgb, currentColor 10%, transparent);
      }
      .b-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex: none;
      }
      .building-menu {
        left: 0;
        right: auto;
        min-width: 260px;
      }
      .menu .grow {
        flex: 1;
      }
      .menu .current {
        color: var(--zfp-accent);
      }
      .menu-row {
        display: flex;
        align-items: center;
        border-radius: 8px;
      }
      .menu-row.current {
        background: var(--zfp-accent-soft);
      }
      .menu-row .grow-btn {
        flex: 1;
        min-width: 0;
      }
      .menu-sep {
        height: 1px;
        background: var(--zfp-divider);
        margin: 4px 6px;
      }
      .small {
        font-size: 12px;
      }
      @keyframes drop {
        from {
          opacity: 0;
          transform: translateY(-6px);
        }
      }
      .body {
        display: grid;
        grid-template-columns: 1fr;
        min-height: 0;
        position: relative;
      }
      .body.editing {
        grid-template-columns: 60px 1fr;
      }
      .body.with-drawer {
        grid-template-columns: 1fr 360px;
      }
      .body.editing.with-drawer {
        grid-template-columns: 60px 1fr 360px;
      }
      .narrow .body,
      .narrow .body.editing,
      .narrow .body.with-drawer,
      .narrow .body.editing.with-drawer {
        grid-template-columns: 1fr;
      }
      .rail {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 10px 0;
        background: var(--zfp-surface);
        border-right: 1px solid var(--zfp-divider);
        z-index: 2;
      }
      .rail .icon-btn {
        width: 42px;
        height: 42px;
        border-radius: 12px;
      }
      .rail-sep {
        width: 28px;
        height: 1px;
        background: var(--zfp-divider);
        margin: 6px 0;
      }
      .narrow .rail {
        position: absolute;
        left: 50%;
        bottom: 16px;
        transform: translateX(-50%);
        flex-direction: row;
        padding: 6px;
        border-radius: 18px;
        border: none;
        box-shadow: var(--zfp-shadow-lg);
        z-index: 6;
        max-width: calc(100% - 24px);
        overflow-x: auto;
      }
      .narrow .rail-sep {
        width: 1px;
        height: 28px;
        margin: 0 4px;
      }
      .stage {
        position: relative;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }
      zfp-canvas {
        position: absolute;
        inset: 0;
      }
      /* Everything floating over the plan lives in one grid so nothing can overlap:
         top [left controls | notices | right controls], bottom [scale bar | toasts + hint | zoom].
         The grid lets clicks through to the plan; only the controls themselves take them. */
      .overlay {
        position: absolute;
        inset: 0;
        z-index: 3;
        pointer-events: none;
        container: zfp-overlay / inline-size;
      }
      .overlay-grid {
        box-sizing: border-box;
        height: 100%;
        display: grid;
        grid-template-columns: auto minmax(240px, 1fr) auto;
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-areas:
          "left notices right"
          ". . ."
          "scale messages zoom";
        gap: 8px 12px;
        padding: 12px 12px 16px;
      }
      .ov-left {
        grid-area: left;
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        min-width: 0;
      }
      /* the layers menu (230px + 2×8px padding) drops below the button: keep it inside this column */
      .ov-left.layers-open {
        min-width: 246px;
      }
      .ov-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 8px;
        max-width: 100%;
      }
      .ov-notices {
        grid-area: notices;
        display: grid;
        justify-items: center;
        align-content: start;
        gap: 8px;
        min-width: 0;
      }
      .ov-right {
        grid-area: right;
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
      }
      /* keeps the canvas's own scale bar (bottom-left, drawn by zfp-canvas) clear of the messages */
      .ov-scale {
        grid-area: scale;
        width: 120px;
      }
      .ov-messages {
        grid-area: messages;
        display: grid;
        justify-items: center;
        align-content: end;
        min-width: 0;
      }
      .ov-messages zfp-toast {
        justify-self: stretch;
        min-width: 0;
      }
      .ov-zoom {
        grid-area: zoom;
        display: flex;
        justify-content: flex-end;
        align-items: flex-end;
      }
      .ov-controls > *,
      .ov-right > *,
      .popover,
      .banner,
      .zoom {
        pointer-events: auto;
      }
      /* Collapsed overlay (HA narrow layout, or a plan too slim for three columns): one column —
         controls share the first row, notices and messages take the full width, zoom stays at the
         bottom-right so it doesn't move when a toast appears. */
      .narrow .overlay-grid {
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: auto auto minmax(0, 1fr) auto auto;
        grid-template-areas:
          "left right"
          "notices notices"
          ". ."
          "messages messages"
          "scale zoom";
      }
      .narrow .ov-scale {
        width: auto;
      }
      /* the narrow tool rail floats over the plan's bottom edge while editing */
      .narrow .body.editing .overlay-grid {
        padding-bottom: 84px;
      }
      /* the bottom sheet covers the plan: keep toasts and notices above it, hide zoom under it */
      .narrow .body.with-drawer .overlay {
        z-index: 9;
      }
      .narrow .body.with-drawer .ov-zoom {
        visibility: hidden;
      }
      .narrow .ov-left.layers-open {
        min-width: 0;
      }
      /* in one column the layers menu pushes the notices down instead of covering them */
      .narrow .popover {
        position: static;
        max-height: 50vh;
      }
      @container zfp-overlay (max-width: 759px) {
        .overlay-grid {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-rows: auto auto minmax(0, 1fr) auto auto;
          grid-template-areas:
            "left right"
            "notices notices"
            ". ."
            "messages messages"
            "scale zoom";
        }
        .ov-scale {
          width: auto;
        }
        .ov-left.layers-open {
          min-width: 0;
        }
        .ov-left .popover {
          position: static;
          max-height: 50vh;
        }
      }
      .fab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 36px;
        padding: 0 12px;
        border-radius: 18px;
        border: 1px solid var(--zfp-divider);
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        color: var(--zfp-text);
      }
      .fab.active {
        border-color: var(--zfp-accent);
        color: var(--zfp-accent);
      }
      .popover {
        position: absolute;
        top: 44px;
        left: 0;
        width: 230px;
        max-height: min(60vh, 480px);
        overflow-y: auto;
        padding: 8px;
        border-radius: 14px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow-lg);
        display: grid;
        gap: 2px;
        animation: drop 0.15s var(--zfp-ease);
      }
      .layer-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 36px;
        padding: 0 8px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
      }
      .layer-row:hover {
        background: var(--zfp-surface-2);
      }
      .layer-row.disabled {
        opacity: 0.45;
        cursor: default;
      }
      .layer-row.disabled:hover {
        background: none;
      }
      .segmented.full {
        display: flex;
        margin-top: 6px;
      }
      .segmented.full button {
        flex: 1;
        justify-content: center;
      }
      .tool-options {
        display: flex;
        gap: 6px;
        max-width: 100%;
        overflow-x: auto;
        scrollbar-width: none;
        box-sizing: border-box;
        padding: 4px;
        border-radius: 20px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        border: 1px solid var(--zfp-divider);
      }
      .item-palette {
        display: flex;
        gap: 2px;
      }
      .item-palette .icon-btn {
        width: 28px;
        height: 28px;
      }
      .tool-options select {
        height: 28px;
        border-radius: 14px;
        border: none;
        background: var(--zfp-surface-2);
        width: auto;
        font-size: 13px;
        padding: 0 8px;
      }
      .tool-options input.tool-num {
        height: 28px;
        width: 84px;
        box-sizing: border-box;
        border-radius: 14px;
        border: none;
        background: var(--zfp-surface-2);
        color: inherit;
        font-size: 13px;
        padding: 0 10px;
      }
      .snap-toggle {
        height: 28px;
        border-radius: 14px;
        border: none;
        padding: 0 10px;
        font: inherit;
        font-size: 13px;
        white-space: nowrap;
        cursor: pointer;
        background: var(--zfp-surface-2);
        color: var(--zfp-text-2);
      }
      .snap-toggle.active {
        background: var(--zfp-accent-soft);
        color: var(--zfp-accent);
        font-weight: 600;
      }
      .banner {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 6px 8px 6px 14px;
        min-height: 36px;
        border-radius: 18px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        font-size: 13px;
        line-height: 1.35;
        animation: drop 0.2s var(--zfp-ease);
      }
      .banner > .icon,
      .banner > .btn,
      .banner > .icon-btn {
        flex: none;
      }
      /* long (Spanish) notices wrap inside their pill instead of growing past the cell */
      .banner .text {
        flex: 1 1 auto;
        min-width: 0;
        padding: 3px 0;
        overflow-wrap: break-word;
      }
      .banner.warn {
        color: var(--zfp-warning);
      }
      .banner.bad {
        color: var(--zfp-error);
      }
      .banner.accent {
        background: var(--zfp-accent);
        color: var(--zfp-on-accent);
        box-shadow: var(--zfp-shadow-lg);
      }
      .banner.accent .btn.primary {
        background: var(--zfp-on-accent);
        color: var(--zfp-accent);
      }
      .banner .dismiss {
        width: 28px;
        height: 28px;
        color: inherit;
      }
      .zoom {
        display: grid;
        border-radius: 14px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        padding: 2px;
      }
      .hint-pill {
        max-width: 100%;
        box-sizing: border-box;
        padding: 8px 16px;
        border-radius: 18px;
        background: color-mix(in srgb, var(--zfp-surface) 92%, transparent);
        backdrop-filter: blur(6px);
        box-shadow: var(--zfp-shadow);
        font-size: 12.5px;
        color: var(--zfp-text-2);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
      }
      .drawer {
        display: grid;
        grid-template-rows: auto 1fr;
        min-height: 0;
        background: var(--zfp-surface);
        border-left: 1px solid var(--zfp-divider);
        z-index: 2;
        animation: slide 0.22s var(--zfp-ease);
      }
      @keyframes slide {
        from {
          transform: translateX(24px);
          opacity: 0;
        }
      }
      .narrow .drawer {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        max-height: 70%;
        border-left: none;
        border-radius: 20px 20px 0 0;
        box-shadow: var(--zfp-shadow-lg);
        z-index: 8;
        animation: sheet 0.25s var(--zfp-ease);
      }
      @keyframes sheet {
        from {
          transform: translateY(40px);
          opacity: 0;
        }
      }
      .drawer-tabs {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 8px 8px 0;
        border-bottom: 1px solid var(--zfp-divider);
      }
      .drawer-tabs button[role="tab"] {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 6px 4px 8px;
        border: none;
        background: none;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        color: var(--zfp-text-2);
        border-bottom: 2px solid transparent;
        transition: color 0.15s, border-color 0.15s;
      }
      .drawer-tabs button[role="tab"].active {
        color: var(--zfp-accent);
        border-bottom-color: var(--zfp-accent);
      }
      .drawer-tabs .close {
        flex: none;
        align-self: center;
      }
      .narrow .drawer-tabs .close {
        transform: rotate(90deg);
      }
      .drawer-body {
        overflow-y: auto;
        overflow-x: hidden;
        padding: 16px;
        display: grid;
        gap: 22px;
        align-content: start;
      }
      .empty {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        padding: 24px;
        background: radial-gradient(circle at 50% 30%, var(--zfp-accent-soft), transparent 60%);
      }
      .empty-card {
        max-width: 440px;
        text-align: center;
        display: grid;
        justify-items: center;
        gap: 12px;
        animation: drop 0.3s var(--zfp-ease);
      }
      .empty-art {
        width: 104px;
        height: 104px;
        border-radius: 32px;
        display: grid;
        place-items: center;
        color: var(--zfp-accent);
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow-lg);
        margin-bottom: 8px;
      }
      .empty h2 {
        margin: 0;
        font-size: 24px;
        font-weight: 500;
      }
      .empty p {
        margin: 0 0 8px;
        color: var(--zfp-text-2);
        line-height: 1.55;
      }
      .btn.big {
        height: 44px;
        padding: 0 22px;
        border-radius: 22px;
        font-size: 15px;
      }
      .loading,
      .center-msg {
        display: grid;
        place-items: center;
        align-content: center;
        gap: 8px;
        color: var(--zfp-text-2);
      }
      .spinner {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 3px solid var(--zfp-accent-soft);
        border-top-color: var(--zfp-accent);
        animation: spin 0.8s linear infinite;
      }
    `]}};customElements.get(`zigbee-floorplan-panel`)||customElements.define(`zigbee-floorplan-panel`,ec);var tc=class extends C{static{this.properties={hass:{attribute:!1},_config:{state:!0},_floorId:{state:!0},_rf:{state:!0},_detail:{state:!0},_imageUrls:{state:!0},_level:{state:!0},_highlight:{state:!0},_tick:{state:!0}}}constructor(){super(),this.imagesRequested=/* @__PURE__ */ new Set,this.siteViewObj=null,this._floorId=null,this._rf=null,this._detail=null,this._imageUrls={},this._level=0,this._highlight=null,this._tick=0}static getConfigElement(){return document.createElement(`zigbee-floorplan-card-editor`)}static getStubConfig(){return{height:420,layers:er,show_floor_tabs:!0,links:`tree`}}setConfig(e){if(!e||typeof e!=`object`)throw Error(`Invalid configuration`);if(e.height!==void 0&&(typeof e.height!=`number`||e.height<150))throw Error(`height must be a number ≥ 150`);if(e.layers&&(!Array.isArray(e.layers)||e.layers.some(e=>!$n.includes(e))))throw Error(`layers must be a list of: ${$n.join(`, `)}`);if(e.layers_version!==void 0&&e.layers_version!==2)throw Error(`layers_version must be 2`);if(e.links&&e.links!==`tree`&&e.links!==`all`)throw Error(`links must be tree or all`);this._config=e,e.floor&&(this._floorId=e.floor),typeof e.level==`number`&&(this._level=e.level)}getCardSize(){return Math.ceil((this._config?.height??420)/50)+1}getGridOptions(){return{columns:12,rows:Math.ceil(((this._config?.height??420)+60)/64),min_columns:6,min_rows:4}}get t(){return _s(this.hass?.locale?.language??this.hass?.language)}connectedCallback(){super.connectedCallback(),this.hass&&this.attach()}disconnectedCallback(){super.disconnectedCallback(),this.detach?.(),this.detach=void 0,this.rfClient?.dispose(),this.rfClient=void 0}attach(){this.detach||(this.ctrl=xs.for(this.hass),this.rfClient=new Ts(e=>this._rf=e),this.detach=this.ctrl.attach(()=>this.onChange()),this.onChange())}willUpdate(e){e.has(`hass`)&&this.hass&&(this.detach?this.ctrl?.setHass(this.hass):this.attach()),e.has(`_config`)&&this.ctrl&&this.onChange()}onChange(){let e=this.ctrl;if(!e?.ready){this._tick++;return}let t=this.cardFloors();if(!this.isSite&&!t.find(e=>e.id===this._floorId)&&(this._floorId=t.find(e=>e.id===this._config?.floor)?.id??t[0]?.id??null),this.isSite){let t=Zr(e.project);t.length&&!t.includes(this._level)&&(this._level=t[0])}let n=this.layers(),r=this.displayedFloorIds(),i=n.devices&&n.suggestions;r.length&&this.rfClient&&(n.heatmap||i)&&this.rfClient.request({project:Oi(e.project),devices:(e.network?.devices??[]).map(e=>({ieee:e.ieee,type:e.type})),links:e.network?.links??[],floorIds:r,suggest:i}),this.resolveImages(),this._tick++}get isSite(){return this._config?.building===`site`}cardFloors(){let e=this.ctrl.project,t=this._config?.building;return U(e,t&&t!==`site`&&e.buildings.some(e=>e.id===t)?t:H(e,this._config?.floor)?.buildingId??H(e,this._floorId)?.buildingId??e.buildings[0]?.id)}displayedFloorIds(){return this.ctrl?.ready?this.isSite?Xr(this.ctrl.project,this._level).map(e=>e.id):this._floorId?[this._floorId]:[]:[]}get siteView(){return this.isSite?(this.siteViewObj?.level!==this._level&&(this.siteViewObj={level:this._level}),this.siteViewObj):this.siteViewObj=null}async resolveImages(){if(this.layers().background)for(let e of this.displayedFloorIds()){let t=H(this.ctrl.project,e)?.background?.imageId;if(t&&!this.imagesRequested.has(t)){this.imagesRequested.add(t);try{let e=await this.ctrl.api.imageUrl(t);this._imageUrls={...this._imageUrls,[t]:e}}catch{this.imagesRequested.delete(t)}}}}layers(){return nr(this._config?.layers,this._config?.layers_version)}render(){if(!this._config)return S;let e=this.t,t=this.ctrl,n=this._config.height??420,r=t?.ready?this.cardFloors():[],i=t?.ready&&this.isSite?Zr(t.project):[],a=t?.ready?H(t.project,this._floorId):void 0,o=this.isSite?!!t?.ready&&t.project.buildings.some(e=>e.visible):!!a,s=(this._config.show_floor_tabs??!0)&&(this.isSite?i.length>1:r.length>1),c=this._detail?t?.network?.devices.find(e=>e.ieee===this._detail):void 0,l=this.layers();return y`<ha-card>
      ${this._config.title||s?y`<div class="head">
            ${this._config.title?y`<div class="title">${this._config.title}</div>`:S}
            ${s?y`<div class="tabs">${this.isSite?i.map(t=>y`<button class=${t===this._level?`active`:``} @click=${()=>{this._level=t,this._detail=null,this.onChange()}}>${e(`site.level`,{n:t})}</button>`):r.map(e=>y`<button class=${e.id===this._floorId?`active`:``} @click=${()=>{this._floorId=e.id,this._detail=null,this.onChange()}}>${e.name}</button>`)}</div>`:S}
          </div>`:S}
      <div class="stage" style="height:${n}px">
        ${t?.ready?o?y`<zfp-canvas
                  .project=${t.project}
                  .floorId=${this._floorId}
                  .network=${t.network}
                  .rf=${this._rf}
                  .editable=${!1}
                  .layers=${l}
                  .linkMode=${this._config.links??`tree`}
                  .selection=${this._detail?[z+this._detail]:[]}
                  .imageUrls=${this._imageUrls}
                  .site=${this.siteView}
                  .highlight=${this._highlight}
                  .t=${e}
                  @zfp-device-click=${e=>this._detail=e.detail.ieee}
                ></zfp-canvas>
                <button class="icon-btn fit" title=${e(`action.fit`)}
                  @click=${()=>this.renderRoot.querySelector(`zfp-canvas`)?.fit()}>
                  ${Y(Qt,18)}</button>
                ${l.heatmap?y`<div class="legend">${sa.slice(0,4).map(t=>y`<span><i style="background:${t.color}"></i>${e(`band.${t.id}`)}</span>`)}</div>`:S}
                ${c?y`<div class="sheet"
                      @zfp-close=${()=>this._detail=null}
                      @zfp-open-device=${e=>this._detail=e.detail.ieee}
                      @zfp-highlight=${e=>this._highlight=e.detail.ieee}
                      @zfp-locate=${e=>{let n=t.project.placements[e.detail.ieee];n&&this.renderRoot.querySelector(`zfp-canvas`)?.centerOn(n)}}
                      @zfp-open-ha=${e=>{history.pushState(null,``,`/config/devices/device/${e.detail.id}`),window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!1}}))}}>
                      <zfp-device-detail closable
                        .device=${c}
                        .placement=${t.project.placements[c.ieee]}
                        .network=${t.network}
                        .floors=${t.project.floors}
                        .rssi=${this._rf?.deviceRssi[c.ieee]}
                        .t=${e}
                      ></zfp-device-detail>
                    </div>`:S}`:y`<div class="msg">${Y($t,36)}<span>${e(`card.no_plan`)}</span></div>`:y`<div class="msg">${t?.loadError??y`<div class="spinner"></div>`}</div>`}
      </div>
    </ha-card>`}static{this.styles=[Ja,Ya,o`
      :host {
        display: block;
      }
      ha-card {
        overflow: hidden;
        height: 100%;
        display: flex;
        flex-direction: column;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px 8px;
        flex-wrap: wrap;
      }
      .title {
        font-size: 16px;
        font-weight: 500;
        flex: 1;
      }
      .tabs {
        display: flex;
        gap: 4px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .tabs button {
        height: 30px;
        padding: 0 12px;
        border-radius: 15px;
        border: none;
        background: var(--zfp-surface-2);
        color: var(--zfp-text-2);
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
      }
      .tabs button.active {
        background: var(--zfp-accent-soft);
        color: var(--zfp-accent);
      }
      .stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 150px;
      }
      zfp-canvas {
        position: absolute;
        inset: 0;
      }
      .fit {
        position: absolute;
        top: 8px;
        right: 8px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
      }
      .legend {
        position: absolute;
        right: 10px;
        bottom: 10px;
        display: flex;
        gap: 10px;
        padding: 4px 10px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--zfp-surface) 88%, transparent);
        backdrop-filter: blur(4px);
        font-size: 11px;
        color: var(--zfp-text-2);
        pointer-events: none;
      }
      .legend span {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .legend i {
        width: 10px;
        height: 10px;
        border-radius: 3px;
      }
      .msg {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        align-content: center;
        gap: 10px;
        text-align: center;
        padding: 24px;
        color: var(--zfp-text-2);
        font-size: 14px;
      }
      .sheet {
        position: absolute;
        top: 8px;
        right: 8px;
        bottom: 8px;
        width: min(320px, calc(100% - 16px));
        overflow-y: auto;
        padding: 16px;
        box-sizing: border-box;
        border-radius: 16px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow-lg);
        animation: slide 0.2s var(--zfp-ease);
        z-index: 2;
      }
      @keyframes slide {
        from {
          transform: translateX(16px);
          opacity: 0;
        }
      }
      .spinner {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 3px solid var(--zfp-accent-soft);
        border-top-color: var(--zfp-accent);
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `]}};customElements.get(`zigbee-floorplan-card`)||customElements.define(`zigbee-floorplan-card`,tc);function nc(e,t){let n={...e};return n.floor||delete n.floor,n.title||delete n.title,n.building||delete n.building,Array.isArray(n.layers)&&(n.layers_version=2),{...n,type:t}}var rc=class extends C{static{this.properties={hass:{attribute:!1},_config:{state:!0},_tick:{state:!0}}}constructor(){super(),this._tick=0}setConfig(e){this._config=e}willUpdate(){this.hass&&!this.detach&&(this.ctrl=xs.for(this.hass),this.detach=this.ctrl.attach(()=>this._tick++))}disconnectedCallback(){super.disconnectedCallback(),this.detach?.(),this.detach=void 0}render(){if(!this.hass||!this._config)return S;let e=_s(this.hass.locale?.language??this.hass.language),t=this.ctrl?.ready?this.ctrl.project:null,n=t?.floors??[],r=(t?.buildings.length??0)>1,i=e=>r?`${t.buildings.find(t=>t.id===e.buildingId)?.name??``} · ${e.name}`:e.name,a=$n.map(t=>({value:t,label:e(`layers.${t}`)})),o=[{name:`title`,selector:{text:{}}},{name:`building`,selector:{select:{mode:`dropdown`,options:[{value:``,label:`—`},...r?[{value:`site`,label:e(`site.all`)}]:[],...(t?.buildings??[]).map(e=>({value:e.id,label:e.name}))]}}},{name:`floor`,selector:{select:{mode:`dropdown`,options:[{value:``,label:`—`},...n.map(e=>({value:e.id,label:i(e)}))]}}},{name:`height`,selector:{number:{min:200,max:1400,step:10,mode:`box`,unit_of_measurement:`px`}}},{name:`layers`,selector:{select:{multiple:!0,mode:`list`,options:a}}},{name:`links`,selector:{select:{mode:`dropdown`,options:[{value:`tree`,label:e(`links.tree`)},{value:`all`,label:e(`links.all`)}]}}},{name:`show_floor_tabs`,selector:{boolean:{}}}],s={title:`card.title`,building:`card.building`,floor:`card.floor`,height:`card.height`,layers:`card.layers`,links:`card.links`,show_floor_tabs:`card.show_tabs`},c={height:420,links:`tree`,show_floor_tabs:!0,...this._config,layers:tr(this._config.layers,this._config.layers_version),floor:this._config.floor??``,building:this._config.building??``};return y`<ha-form
      .hass=${this.hass}
      .data=${c}
      .schema=${o}
      .computeLabel=${t=>e(s[t.name])}
      @value-changed=${e=>{this._config=nc(e.detail.value,this._config.type),this.dispatchEvent(new CustomEvent(`config-changed`,{detail:{config:this._config},bubbles:!0,composed:!0}))}}
    ></ha-form>`}};customElements.get(`zigbee-floorplan-card-editor`)||customElements.define(`zigbee-floorplan-card-editor`,rc),window.customCards=window.customCards??[],window.customCards.some(e=>e.type===`zigbee-floorplan-card`)||window.customCards.push({type:`zigbee-floorplan-card`,name:`Zigbee Floorplan`,description:`Zigbee2MQTT mesh, devices and estimated coverage on your floor plan.`,preview:!0}),console.info(`%c ZIGBEE-FLOORPLAN %c 0.1.0 `,`color:#fff;background:#7c3aed;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px`,`color:#7c3aed;background:#ede9fe;border-radius:0 4px 4px 0;padding:2px 4px`);