// Sampling grid for the lightweight renderer. See tools/blender/ember-atlas.cjs.
export const cells=[1,17,33,49,53,57,61,65,69,76,82,87,93,106,128,151];
export const angles=id=>['fighter','rogue','wizard'].includes(id)?16:8;
export const span=id=>({kraken:2.35,maw:2.3,sun:2.32,cinder:2.4,cleaver:2.15,queen:2.3})[id]||1.93;
