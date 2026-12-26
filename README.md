[![Open Orbitals — a luminous peach and violet 3d orbital](orbitals-1800.webp)](https://ayzonsmoke.github.io/Orbitals/)

# Orbitals

**[Launch Orbitals in your browser](https://ayzonsmoke.github.io/Orbitals/)** · [Download the offline edition](https://github.com/ayzonsmoke/Orbitals/raw/refs/heads/main/Orbitals.html)

Rotate all 30 hydrogen orbitals through the fourth shell, reveal their nodes and compare probability clouds. Works on phones and desktops without an account. For offline use, open the downloaded HTML file in a modern browser.

## Three things to try

- In **Explorer**, rotate 3dxy, then switch to 3dx²−y² in the library. Compare where the axes cross the lobes. Use the arrow keys with the cloud focused, or drag and pinch.
- Open **Field guide → Find a hidden shell**. Move the section through 2s. In Orbital details, use the probability slider and find the node near two Bohr radii.
- In **Atom Builder**, try pairing a 2p electron too soon in oxygen. Then finish the ground state and count the unpaired electrons. **Challenges** gives five questions and remembers your best score locally if browser storage is enabled.

## Experiments

Use **Compare** beside Orbital details to put your current cloud alongside another. Drag either view to rotate both. Shared scale uses the same length per pixel. The graph compares radial probability density and the slider reports cumulative probabilities. Hydrogen energies use the approximation −13.6 eV / n².

In **Detections**, start a fresh random sample and pause at different counts. The underlying coordinates are unweighted samples. Colours indicate whether each measurement is inside your sphere. Export the positions as CSV to calculate the inside fraction yourself. Coordinates and distances are in Bohr radii in the original orbital frame. Turning the camera leaves the data unchanged.

In Explorer, the wireframe control reveals nodal surfaces. Plane disks and cones end at the edge of the drawn model. Radial nodes are shown as wireframe spheres.

## Model

The explorer samples real hydrogen orbitals through n = 4. Each stationary view uses 390,000 candidate points drawn from a numerical radial distribution and rejection-sampled real spherical harmonics. Rotation uses a smaller subset. The radial distribution includes the spherical volume factor and uses associated Laguerre polynomials. The probability probe integrates on a finite grid. The graph is scaled to its highest peak.

The display boosts angular contrast and fades the tails. Each orbital is scaled separately. The central light is a nucleus marker. Cross sections have finite thickness, so nodal surfaces may show faint residual samples. In 4fxyz the section starts off centre because all three coordinate planes are nodes. The two colours encode relative wavefunction sign. Real combinations with nonzero |m| mix opposite magnetic quantum numbers.

Atom Builder is a separate ground-state exercise for the first 18 neutral atoms. It uses upward spin first by convention. The plotted hydrogen clouds do not model shielding in many-electron atoms.

## Development

Edit index.html, style.css, cloud.js, nodes.js, app.js, activities.js and lab.js. Run `node bundle.cjs` in this directory to regenerate the portable file. Run `node verify.cjs` to check the model with Node.js. The browser checks in lab-test.cjs use Playwright Core and Chrome and write screenshots to work/orbitals-qa under the working directory.
