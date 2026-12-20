export const sizes=Object.freeze({small:.084,medium:.12,large:.16});
export function sizeOf(name){if(!Object.hasOwn(sizes,name))throw Error('Unknown size: '+name);return sizes[name];}
