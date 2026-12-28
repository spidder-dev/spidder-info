from spidder import component, saved_state
from spidder.ui import Switch


@component
def Mute(channel: str):
    muted, set_muted = saved_state(f"muted-{channel}", False)
    return Switch(muted, on_change=set_muted, label=f"Mute {channel}")
