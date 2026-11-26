/* Supporting prompt templates, shown under "Refine this edit". Each build(c, r) returns an array of lines.
   c = project context (plan.js), r = refine inputs {styleUrl, styleNotes}. */
(function (g) {
  const AV = (g.AV = g.AV || {});

  AV.supporting = [
    {
      id: 'style', title: 'Style Recipe',
      when: 'You like how another video is paced and want to borrow the idea, not copy it.',
      inputs: ['styleUrl', 'styleNotes'],
      build: function (c, r) {
        const url = (r.styleUrl || '').trim();
        const notes = (r.styleNotes || '').trim();
        return [
          'Create a reusable Style Recipe from a reference video. The recipe is a set of parameters, not a copy.',
          'Reference URL: ' + (url || '[none given]'),
          'My timestamped observations:',
          notes || '[none given]',
          '',
          '1. Describe the reference as parameters: pacing (seconds per shot), cuts, caption density, transitions, graphic placement and sound cues.',
          '2. If you cannot open the URL or my notes are too thin, ASK me for specific timestamped observations or sample frames. Do not guess.',
          '3. Write an ORIGINAL treatment for my project (' + c.title + ', ' + c.frameShort + ', ' + c.langName + ') that uses these parameters with my own material.',
          '4. Do not reuse the reference’s footage, music, artwork or wording.',
          '5. Propose one short test (10 to 20 seconds) to try the treatment before applying it everywhere.'
        ];
      }
    },
    {
      id: 'broll', title: 'Searchable B-roll Index',
      when: 'You have many clips and need to find the right extra shot fast.',
      build: function (c) {
        return [
          'Build a searchable B-roll index with a local editor workflow.',
          '1. Scan Footage/ and write Working/broll-index.csv with columns: original_filename, useful_time_range, scene_tags, shot_size, orientation, permission_status.',
          '2. Preserve all names and originals. Do not rename or modify any file.',
          '3. Rank matching clips against Working/cut-list.csv, one ranked list per beat.',
          '4. Mark permission_status as unknown when you cannot tell. Never assume permission.'
        ];
      }
    },
    {
      id: 'license', title: 'Asset and License Log',
      when: 'You use any music, image or clip that the school did not make.',
      build: function () {
        return [
          'Create Working/asset-log.csv for every outside asset.',
          'Columns: asset, source_url, creator, license, permitted_destination, attribution_text.',
          'Prefer existing school material. Where rights are unclear, write PLACEHOLDER and list what I need to find out. Never assume a license.'
        ];
      }
    },
    {
      id: 'framing', title: 'Framing Review',
      when: 'Before you export, to catch titles covering faces or controls.',
      build: function (c) {
        return AV.previewTask(c);
      }
    },
    {
      id: 'intro3d', title: 'Intro and 3D',
      when: 'You want a reusable 15-second intro, or a 3D shot, and will test small first.',
      build: function (c) {
        return [
          'Optional 15-second landscape intro template (HyperFrames), with editable text, brand colours and timing:',
          '- 0 to 2 s: school name or logo',
          '- 2 to 10 s: the title "' + c.title + '" and one supporting line',
          '- 10 to 15 s: settle and fade out',
          'Put the text, hex colours and timings at the top of one file. School colours: [add hex codes here].',
          '',
          'For any 3D shot: first make a low-resolution animatic and wait for my approval. Then render a few representative frames at full size and tell me the time per frame, so I can estimate the full render before starting it.'
        ];
      }
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
