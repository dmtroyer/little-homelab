# Little Homelab

A small browser sandbox for building a 6U rack under a desk. Open [index.html](index.html) in a browser. The game uses plain JavaScript, SVG and Web Audio. All files are local and there is no build step.

![A powered rack with a switch, patch panel, three servers and a PDU](docs/little-homelab.png)

## Your first link

1. Drag a PDU, switch, patch panel and server into empty slots. You can also select each device and then choose its slot.
2. Choose **Power** to see the rear. Connect **AC IN** on the PDU to the wall outlet on the right. The PDU switches on. Connect the switch and server to separate PDU outlets.
3. Switch to **Front** and press the switch and server power buttons. Amber means the device is starting up.
4. On the **Front**, choose a cable color. Connect a switch port to any numbered patch panel port, such as port 3.
5. On the **Rear**, find the same number and connect it to a server LAN port. Numbering runs right to left here. The panel needs no power. The link lights turn green when the switch and server have both booted.

The panel connects each front socket to the rear socket with the same number. A number tag takes the color of the cable on the opposite side. You can use different colors for the two cables. Hover over a socket or tap a cable to trace a connection.

## Cable management

- Drag along a cable to shape it. Drag again elsewhere to add another bend. Double-click the cable to reset its route.
- Click a plug to move it to a free port or choose **Disconnect**. You can also drag it into empty space.
- Unplugging the wall cord shuts down the rack. Plugging it back in enables the PDU. Use the front buttons to restart the switch and servers.
- Move installed equipment by its face. Drop it on Inventory to remove it along with its attached cables.
- Use **Esc** to cancel an action and **⌘ Z** or **Ctrl Z** to undo changes. Zoom in with **+**, then drag the background to pan.

## Saves and checks

The game saves to browser local storage when available. Keep using the same browser profile and page address. Opening the game at a different location can give you a separate rack. Undo history and active boot timers last for the current page session.

Existing saves with a PDU gain a wall cord and keep their power state. Older saves with front-to-rear cables gain a patch panel in the nearest free slot to the switch. Each old lead becomes two cables with the original color and fresh bends. The previous save stays in its original storage key.

Open [tests/index.html](tests/index.html) to run the rack model checks. They use a separate in-memory rack and leave the game save untouched.
