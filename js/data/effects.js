/* Effects Library: 12 visual patterns from the PRD.
   `video`  = instruction used for footage projects.
   `still`  = adaptation used for image projects (screenshots, photos, mixed).
   `ref`    = reference timestamp in the SkillPay short, or null for "full short".
   Use these as references for ORIGINAL designs with cleared assets. */
(function (g) {
  const AV = (g.AV = g.AV || {});
  AV.effectsReference = { label: 'SkillPay short', url: 'https://www.youtube.com/watch?v=dP2WBIIPcfE' };

  AV.effects = [
    {
      id: 'orbit', name: 'Orbit', ref: '00:05', refSeconds: 5,
      description: 'Rounded cards revolve in 3D around the speaker.',
      video: 'Revolve rounded cards in 3D. Layer cards behind and in front of a masked subject without covering faces or essential text.',
      still: 'Use screenshot cards in still-image projects. Revolve rounded screenshot cards in 3D and layer them behind and in front of a masked subject without covering faces or essential text.',
      goodFor: 'Showing several screens or ideas around one subject.'
    },
    {
      id: 'frame-break', name: 'Frame Break', ref: '00:09', refSeconds: 9,
      description: 'A hand or object breaks out of a bright rectangular frame.',
      video: 'Place a hand or object cutout over a bright rectangular frame. Use rotoscoping for motion.',
      still: 'Place a hand or object cutout over a bright rectangular frame. Use a single mask for a still image.',
      goodFor: 'A strong opening shot.'
    },
    {
      id: 'digital-zoom', name: 'Digital Zoom', ref: '00:14', refSeconds: 14,
      description: 'Ease in on a key statement or control, hold, then return.',
      video: 'Ease in on a key statement or interface control, hold as needed, then return to the wider frame.',
      still: 'Ease in on the key statement or the exact interface control, hold long enough to read it, then return to the wider frame.',
      goodFor: 'Screenshots: showing the exact button or field.'
    },
    {
      id: 'phone-mockup', name: 'Phone Mockup', ref: '00:19', refSeconds: 19,
      description: 'Screen recordings or screenshots inside a phone bezel.',
      video: 'Insert screen recordings or ordered screenshots into a phone bezel, with a subtle shadow.',
      still: 'Insert the ordered screenshots into a phone bezel, with a subtle shadow.',
      goodFor: 'App and website tutorials.'
    },
    {
      id: 'checklist', name: 'Checklist', ref: '00:24', refSeconds: 24,
      description: 'Checkmarks and highlighted rows appear in sequence.',
      video: 'Reveal checkmarks and highlight rows in sequence as the narration or tutorial reaches them.',
      still: 'Reveal checkmarks and highlight rows in sequence as the tutorial reaches each item.',
      goodFor: 'Steps, rules and things to bring.'
    },
    {
      id: 'chart-grow', name: 'Chart Grow', ref: '00:33', refSeconds: 33,
      description: 'A chart line draws itself on screen.',
      video: 'Draw the chart line progressively using supplied data. Keep labels, points and units legible.',
      still: 'Draw the chart line progressively using supplied data. Keep labels, points and units legible.',
      goodFor: 'Results, attendance or progress numbers.'
    },
    {
      id: 'background-replacement', name: 'Background Replacement', ref: '00:39', refSeconds: 39,
      description: 'The subject is cut out and placed in a new setting.',
      video: 'Isolate the subject, feather edges and composite a new environment. Check edges at final size.',
      still: 'Isolate the subject, feather edges and composite a new environment. Check edges at final size.',
      goodFor: 'A clean title shot. Check edges closely.'
    },
    {
      id: 'paper-cut', name: 'Paper Cut', ref: '00:43', refSeconds: 43,
      description: 'A cutout with a textured white paper outline on a simple backdrop.',
      video: 'Place a cutout with a textured white paper outline on a backdrop with minimal accents.',
      still: 'Place a cutout with a textured white paper outline on a backdrop with minimal accents.',
      goodFor: 'Friendly, craft-style titles for children.'
    },
    {
      id: 'vertigo', name: 'Vertigo', ref: '00:49', refSeconds: 49,
      description: 'Subject stays the same size while the background zooms and blurs.',
      video: 'Keep subject size stable while scaling and blurring the separate background for a simulated dolly zoom.',
      still: 'Keep subject size stable while scaling and blurring the separate background layer for a simulated dolly zoom.',
      goodFor: 'One dramatic moment. Use once.'
    },
    {
      id: 'cover-story', name: 'Cover Story', ref: '00:57', refSeconds: 57,
      description: 'Magazine-cover look with a masthead behind the subject.',
      video: 'Use a masthead behind the subject, a thin frame, and editorial callouts. Use supplied issue details where relevant.',
      still: 'Use a masthead behind the subject, a thin frame, and editorial callouts. Use supplied issue details where relevant.',
      goodFor: 'Thumbnails and event title shots.'
    },
    {
      id: 'segmented-progress', name: 'Segmented Progress Bar', ref: null, refSeconds: null,
      description: 'A bar with one segment per real step.',
      video: 'Show one segment per real step or item. Advance at the start of each step.',
      still: 'Show one segment per real step or item. Advance at the start of each step.',
      goodFor: 'Step-by-step tutorials. Tells parents how far along they are.'
    },
    {
      id: 'circular-pip', name: 'Circular Picture-in-Picture', ref: '00:28', refSeconds: 28,
      description: 'A speaker or detail shown in a circular inset.',
      video: 'Put a speaker or portrait in a circular inset.',
      still: 'For a screen-only tutorial use a circular detail crop where useful. Otherwise put a portrait in a circular inset.',
      goodFor: 'Showing a speaker next to what they explain.'
    }
  ];

  AV.effectLink = function (e) {
    if (!e.refSeconds) return AV.effectsReference.url;
    return AV.effectsReference.url + '&t=' + e.refSeconds + 's';
  };
})(typeof window !== 'undefined' ? window : globalThis);
