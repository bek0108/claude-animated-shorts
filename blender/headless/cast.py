"""The cast of the headless chicken short. Same Look in every scene: never edit per scene."""
from stickman import Look
from chicken import Bird

# Lloyd Olsen, the farmer: blue bib overalls over a red shirt, straw hat with a red band.
LLOYD = Look('Lloyd',
             torso_r=0.118, torso_len=0.50, shoulder_w=0.150,
             outfit='overalls', hat='straw',
             vest_col='#3f6fa8', stripe_col='#2f5a90', stripe_metal=0.0, shirt_col='#c8443a',
             hat_col='#e3c46f', hat_band_col='#8a2a22', boot_col='#5a3a22', button_col='#d9b04f')

# Clara Olsen, his wife: teal dress, white apron, brown hair in a bun.
CLARA = Look('Clara',
             thigh=0.39, shin=0.39, upper=0.29, fore=0.29, torso_r=0.105, torso_len=0.46, shoulder_w=0.138,
             head_r=0.222, outfit='dress', hat='bun',
             vest_col='#3f9a8c', stripe_col='#f6f3ea', stripe_metal=0.0, shirt_col='#f6f3ea',
             hair_col='#6b4428', boot_col='#3a2a22')

# Mike: silver-laced Wyandotte rooster. MIKE_HEAD = Mike before the axe; MIKE = after (headless).
MIKE = Bird('Mike', head=False, scale=1.3)
MIKE_HEAD = Bird('Mike', head=True, scale=1.3)

# Background hens (Rhode Island Reds).
HEN_A = Bird('HenA', rooster=False, head=True, scale=1.0, lace=0, body_col='#b4532c', tail_col='#3a2418',
             lace_col='#5a2a18')
HEN_B = Bird('HenB', rooster=False, head=True, scale=0.95, lace=0, body_col='#a8492a', tail_col='#2f1d14',
             lace_col='#4f2416')
