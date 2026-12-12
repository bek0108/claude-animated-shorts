"""The cast of the railroad short. Same Look in every scene: never edit per scene."""
from stickman import Look

TOM = Look('Tom',
           torso_r=0.112, torso_len=0.50, shoulder_w=0.145,
           vest_col='#ea7a2c', stripe_col='#dfe3e6', shirt_col='#35445a',
           hat_col='#f1c232', boot_col='#4a3526')

BOSS = Look('Boss',
            thigh=0.40, shin=0.40, torso_r=0.150, torso_len=0.52, shoulder_w=0.175,
            belly=1.18, head_r=0.235,
            vest_col='#b8c23e', stripe_col='#e3e5e2', shirt_col='#6a4a3a',
            hat_col='#f3f2ec', boot_col='#2f2a26',
            brow_col='#6b665f', brow_r=0.019, brow_len=0.10,
            mustache=True, mustache_col='#77716a')

# Scene 6 (years later): the same Tom, same vest/hat/colours, now with a mustache.
TOM_OLD = Look('Tom',
               torso_r=0.112, torso_len=0.50, shoulder_w=0.145,
               vest_col='#ea7a2c', stripe_col='#dfe3e6', shirt_col='#35445a',
               hat_col='#f1c232', boot_col='#4a3526',
               mustache=True, mustache_col='#3b3632')

# The nervous new kid in scene 6.
KID = Look('Kid',
           thigh=0.39, shin=0.39, upper=0.29, fore=0.29, torso_r=0.104, torso_len=0.46,
           shoulder_w=0.138, head_r=0.225,
           vest_col='#4f95c2', stripe_col='#e4e7e9', shirt_col='#e3ddd0',
           hat_col='#ee8b3b', boot_col='#5a4030')
