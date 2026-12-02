// Edit these values, save, and Vite will refresh the open preview.
// These are coordinates in Marble's exported scene, not measured meters.
export const VIEW_HEIGHT = {
  human: 1.55,
  dog: 0.55,
};

export const LOOK_HEIGHT = {
  human: 1.2,
  dog: 0.6,
};

// 0 = original colors; 1 = full deuteranopia-inspired transformation.
// The matrix is from Machado et al. (2009), a model of HUMAN deuteranopia:
// https://doi.org/10.1109/TVCG.2009.113
// Neitz et al. (1989) found two dog cone classes (~429 and 555 nm):
// https://doi.org/10.1017/S0952523800004430
// This human matrix is a visual analogy, NOT a calibrated canine model.
export const DOG_COLOR_STRENGTH = 1;

export const DEUTERANOPIA_MATRIX = [
   0.367322, 0.860646, -0.227968,
   0.280085, 0.672501,  0.047413,
  -0.011820, 0.042940,  0.968881,
];

// Scent anchors in the exported room's coordinates (x, y, z).
// These are visual storytelling parameters, not measured odor diffusion.
// intensity: visibility; spread: shape width; decayRate: visual fading.
// revealDistance is an artistic proximity threshold in scene units, not a smell measurement.
export const SCENT_SOURCES = [
  {
    id: 'door', type: 'trail', label: 'Doorway → rug · passage trace',
    meaning: 'A possible route someone took through the room',
    color: '#B88732', position: [0.3610522841703423, -0.10302618809549097, -3.0883058985276812],
    direction: [-0.3420201433256687, 0.9396926207859084],
    intensity: 1, spread: 0.23, decayRate: 1.25, length: 1.75, revealDistance: 1.7,
  },
  {
    id: 'door_back', type: 'trail', label: 'Back doorway · passage trace',
    meaning: 'A possible passage from the back doorway',
    color: '#B88732', position: [-2.575005438048427, -0.01580393357760851, -3.903606979955101],
    direction: [0.6819983600624985, 0.7313537016191705],
    intensity: 1, spread: 0.22, decayRate: 1.25, length: 1.65, revealDistance: 1.7,
  },
  {
    id: 'door_side', type: 'trail', label: 'Side doorway · passage trace',
    meaning: 'A possible passage from the side doorway',
    color: '#B88732', position: [-2.172355545614244, 0.08602157709288288, -2.10300221007692],
    direction: [0.8090169943749475, -0.587785252292473],
    intensity: 1, spread: 0.22, decayRate: 1.25, length: 1.2, revealDistance: 1.7,
  },
  {
    id: 'bed', type: 'cloud', label: 'Dog bed · resting trace',
    meaning: 'A place of repeated rest and bodily contact',
    color: '#526CB3', position: [-1.2351720197142573, 0.2, -1.0919706659644195],
    intensity: 1, spread: 0.45, decayRate: 0.4, revealDistance: 1.8,
  },
  {
    id: 'blanket', type: 'cloud', label: 'Sofa blanket · familiar trace',
    meaning: 'A possible cue associated with a familiar person',
    color: '#526CB3', position: [1.2684267176635589, 0.4620126824480064, -1.4705754666333848],
    intensity: 1, spread: 0.34, decayRate: 0.5, revealDistance: 1.8,
  },
  {
    id: 'basket', type: 'cloud', label: 'Clothes basket · contact trace',
    meaning: 'A possible trace left through ordinary human contact',
    color: '#526CB3', position: [-1.6719173101875666, 0.40986576010241366, -0.6384563512488071],
    intensity: 1, spread: 0.28, decayRate: 0.65, revealDistance: 1.55,
  },
  {
    id: 'bowl', type: 'cluster', label: 'Food bowl · recent activity',
    meaning: 'A place where food and expectation may guide attention',
    color: '#E8DCA5', position: [-0.4541241264252895, 0.18221835038052558, -2.9862070072017928],
    intensity: 1, spread: 0.19, decayRate: 0.3, revealDistance: 1.5,
  },
  {
    id: 'kitchen_food', type: 'cluster', label: 'Kitchen threshold · food activity',
    meaning: 'A possible food cue near the kitchen, without specifying a measured odor',
    color: '#E8DCA5', position: [3.2, 0.85, 2.45],
    intensity: 0.9, spread: 0.33, decayRate: 0.85, revealDistance: 2.35,
  },
  {
    id: 'sofa_contact', type: 'cloud', label: 'Sofa cushion · contact trace',
    meaning: 'A possible trace of repeated contact on the seat',
    color: '#526CB3', position: [1.7, 0.56, -1.05],
    intensity: 0.8, spread: 0.29, decayRate: 0.55, revealDistance: 1.7,
  },
  {
    id: 'window_sill', type: 'window', label: 'Outdoor greenery · window seam',
    meaning: 'A speculative cue associated with plants beyond the window and on its sill',
    color: '#78996B', position: [0.18, 1.04, 2.95], end: [-1.94, 1.04, 1.23],
    intensity: 0.95, spread: 0.065, decayRate: 0.65, revealDistance: 3.1,
  },
];

export const HUMAN_CROUCH_HEIGHT = 0.85;
