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
