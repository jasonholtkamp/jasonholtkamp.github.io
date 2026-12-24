// The write-ups themselves. This is the file to edit.
// lead: the opening paragraph. facts: the table beside it. parts: the numbered sections, each with a heading (h), paragraphs (p) and a figure (fig).
// Text with no figure runs across the page in two columns. Add one: true to a section to keep it in one full-width column instead.
// A paragraph that starts with "?" shows as a red note about something still missing. Add draft: true to a write-up to label it a first draft.
const STORIES = {
  statorEM: {
    lead: 'KickStage Consulting wanted a generator for hybrid-powertrain drones whose windings are printed on a circuit board instead of wound from wire. I led the six-person team that took this on as a senior capstone project. I also handled the electromagnetic side, designing the stators in KiCad and simulating them in Ansys Maxwell. We were unable to build a rotor with magnets in it in time, so everything in this half of the write-up is simulated.',
    facts: [['Target', '2 kW at 24 V, three-phase'], ['Speed', '9,500 rpm'], ['Size', '6-inch stator'], ['Simulated layout', '12 coils, 16 poles, SSDR topology'], ['Distortion', '5 to 10%'], ['Tools', 'Ansys Maxwell 3D, KiCad'], ['Sponsors', 'KickStage Consulting and LiftWorks'], ['Award', 'Second place, ASME San Diego']],
    parts: [
      { h: 'PCB Stators', p: [
        'Most electric motors rely on an iron core. A coreless motor saves weight and avoids iron losses, but then the winding has nothing to support it. The usual solution is to weave the wire into a shape that supports itself, but this is difficult to do at any real volume. If the winding is etched onto a circuit board instead, it needs no special weave, and any PCB manufacturer can produce it.',
        'The generator was designed for a hybrid powertrain, where a small gas engine provides the mechanical power and the generator converts it to electricity during flight. LiftWorks, a subsidiary of KickStage, builds these for drones that do jobs like power line inspection, which is otherwise done by helicopter.',
      ],
        fig: { type: 'photo', src: 'media/stator-layout.webp', cap: 'One of the 12-coil stators I laid out in KiCad and simulated.', alt: 'Circuit board layout of a ring-shaped stator with twelve wedge-shaped spiral coils' } },
      { h: 'The 48-amp problem', p: [
        'KickStage wanted 24 V straight out of the stator, with no converter to step the voltage down. At 2 kW, that works out to about 48 A, assuming a perfect power factor. If the winding has a resistance of just 1 Ω, 48 A produces about 2,300 W of heat, which is more than the intended electrical power output.',
        'Because the heat scales with the square of the current, splitting the current between layers helps a lot. Ten layers carrying just under 5 A each make about 230 W in total. This is still a lot of heat for a 6-inch piece of FR4, but it was at least a problem we could work on, so the goal became to maximize current at 24 V in a single layer.',
      ],
        fig: { type: 'plot', cap: 'Heat produced when 48 A is split evenly between layers, at 1 Ω per layer.', x: [1, 12], xu: 'layers', xdp: 0, y: [0, 2400], yu: 'W', dp: 0, mark: [0, 10], traces: [['Copper loss', n => 2304 / n]] } },
      { h: 'Simulation set-up', p: [
        'Each stator was drawn in KiCad, placed between two rotors in Fusion, and simulated in Maxwell. All of the voltage came from the rotor magnets moving past the coils at 9,500 rpm, and each motor phase was wired to a dummy load. This simplified setup was great for comparing designs, but not for predicting the performance of a real generator.',
        'To keep the number of variables under control, I only considered concentric windings and left out the traces that connect the coils to each other. I also left out the board itself, since FR4 isn’t magnetic and has no real effect on the field. The air gap was swept from 0.5 mm to 5 mm.',
      ],
        fig: { type: 'photo', src: 'media/dummy-load.svg', cap: 'The Maxwell circuit dummy loads. Each stator phase was connected to an independent pair of 100 Ω resistors.', alt: 'Circuit diagram with three identical branches, one for each phase: ground, a 100 ohm resistor, the stator winding, another 100 ohm resistor, and ground' } },
      { h: 'The simulated generator', p: [
        'Two rotors face each other across the board. A north pole on one always lines up with a south pole on the other, so the field runs straight through the copper from one rotor to the next.',
        'This is called an N-S TORUS layout. It doesn’t require a ferrous backplane for the stator, but it only works if the magnets are the right way around, which turned out to be harder than one might expect.',
      ],
        fig: MODELS.ssdr },
      { h: '86% distortion', p: [
        'The three phases should be clean sine waves. My first results looked like static, with a total harmonic distortion (THD) of about 86%.',
        'I went through the obvious suspects first. Making the rotors steel instead of aluminum brought the distortion down to 81%. Switching the coils from stranded to solid conductors did nothing, and neither did merging the two moving regions into one. Rotating the coils instead of the rotors generated a perfectly flat line at zero volts after a 7-hour-long simulation. Reducing the model to a single rotor finally produced something that looked like a generator output, with a THD of about 17%, so the problem had to be from the interaction of the two rotors.',
      ],
        fig: { type: 'plot', x: [0, 1.6], xu: 'ms', y: [-2, 2], mark: false, traces: [['Phase A', VOLTS_BEFORE.A, '#ff5a5a'], ['Phase B', VOLTS_BEFORE.B, '#4dff4d'], ['Phase C', VOLTS_BEFORE.C, '#4dc3ff']], cap: 'Voltage waveform from a Maxwell simulation with two rotors, before the fix. The y-axis is in volts.', alt: 'Voltage plot in which all three phases look like random noise' } },
      { h: 'Monopoles don’t exist (in Maxwell)', p: [
        'Eventually, I stopped troubleshooting the simulation and went back to the physics. The voltage in a coil is linear in the flux passing through it, so the result with two rotors should be the sum of the results from each rotor alone. I ran them separately and got two sets of clean sine waves -- 180° out of phase with each other. Adding them together cancelled almost everything but noise. The two rotors were canceling each other out.',
        'The problem was how I had defined the magnets. Maxwell has no such thing as a “north” magnet; a magnet has a direction, given as a vector in global coordinates. In my simulation, the poles facing each other across the board were the same, and with no iron in the middle to carry the flux away, the two fields cancel right where the coils are. Reversing the direction of the magnets on one rotor brought the distortion down to between 5 and 10%, which is about what the literature suggested for similar windings.',
      ],
        fig: { type: 'plot', wide: true, x: [0, 1.6], xu: 'ms', y: [-60, 60], mark: false, traces: [['Phase A', VOLTS.A, '#ff5a5a'], ['Phase B', VOLTS.B, '#4dff4d'], ['Phase C', VOLTS.C, '#4dc3ff']], cap: 'Voltage waveform from a Maxwell simulation with two rotors, after the fix. The y-axis is in volts, spanning a much wider scale than before.', alt: 'Voltage plot showing three clean sine waves, one for each phase' } },
      { h: 'Lessons learned', p: [
        'With working simulations, a few things became clear. The air gap was a compromise: at 2 mm the distortion was 5 to 10%, at 1 mm it increased to about 20%, but past 3 mm too much of the flux was lost. Concentric windings also made far more voltage than we wanted at almost any number of turns, so they’re a poor fit for a low-voltage, high-current generator. Radial or parallel windings would be a better place to start, as their lower path length reduces resistance, increases efficiency, and decreases voltage.',
        'If I had a say in the requirements, I would let the stator run at high voltage and put a converter after it. Trying to output 48 A from a circuit board is an unnecessarily hard and inefficient way to generate 24 V power.',
        'We had also planned on using Halbach arrays, in which the magnets are arranged to push most of the field toward the board. They need custom-fabricated magnets and are difficult to assemble, and we didn’t get that far. In fact, the project was so rushed that my team and I were unable to mount any magnets to the rotors at all, hence why I only discussed simulations in this write-up.',
        'The biggest obstacle in the simulation process was the workflow. Each simulation took several hours, and changing the coil parameters required editing the circuit in KiCad, importing the STEP file into Fusion to add the rotors and edit the traces to be easier to simulate, and then importing the assembly into Maxwell. Someday soon, I want to revisit this project and leverage AI’s programming abilities to speed up the process so I can get some meaningful characterizations out of it.',
      ] },
    ] },

  statorMech: {
    lead: 'This is the hardware side of my capstone project. I designed and machined a testbench that spins a custom rotor 1 mm from a hot stator, in order to find out how well the rotor can cool it. This simple design worked up to about a third of the generator’s target speed.',
    facts: [['Frame', 'Three 1-inch 6061 aluminum blocks on 80/20 rail'], ['Drive', 'BLDC motor, 8 mm stainless shaft'], ['Top speed', '3,000 rpm'], ['Best result', 'Hottest point went from 114 °C to 68 °C'], ['Sensors', 'Three thermocouples, read by an ESP32'], ['Test stators', '6 coils, 2 layers, 1 oz copper'], ['My part', 'Testbench design and machining, safety, team lead']],
    parts: [
      { h: 'The testbench', p: [
        'A brushless motor turned an 8 mm shaft that carried one or two rotors, with the stator clamped in the gap next to them. Two of the aluminum blocks hold self-aligning bearings rated for 40,000 rpm, and the third holds the motor. Each bearing block splits along the middle of its bearing hole, so the shaft can be installed or replaced without a press.',
        'Our rotor fabricator was unable to balance the rotors for the target speed, so I knew early on that we weren’t going to reach 9,500 rpm. For that reason I built the base out of spare 80/20 rail rather than buying a fixture plate, relying on the bearings and a flexible shaft coupling to make up for the resulting poor alignment.',
      ],
        fig: MODELS.testbench },
      { h: 'The test stator', p: [
        'Testing a real stator would have required rotors with magnets attached. We narrowed the scope to thermals instead, so the boards on the testbench are really just heaters in the shape of a stator, featuring six coils of thin 1 oz copper. We heated them by pumping DC through them with a bench supply. The 30-turn version measured 37.4 Ω, so 1 A of constant current gives about 37 W.',
        'The boards were made hexagonal in order to make fixturing them easier, as no hardware could safely fit in the air gap between the rotors and stator. They were designed by my teammate, Kenneth Su, in Altium and produced by PCBWay, arriving mere days before tariff troubles would delay everything else we tried to order past the deadline for it to be useful.',
      ],
        fig: { type: 'photo', src: 'media/board-ohms.jpg', cap: 'The 30-turn test board’s resistance being measured.', alt: 'Green hexagonal circuit board connected to a multimeter reading 37.43 ohms' } },
      { h: 'Cooling via rotors', p: [
        'Extra parts are extra weight on a drone, so we wanted to see if the rotors could do the cooling themselves. My teammates ran the airflow simulations. Their designs have curved blades near the rim, where the rotor is moving fastest, and holes near the center, where the hot air might otherwise sit still.',
        'The first rotor was cut out on a waterjet, turned on a lathe, and then finished on a CNC mill in the UCSD machine shop. The optimized design had 30 holes instead of 18, each twice the diameter. We ordered it from PCBWay, and it showed up two weeks late, so it was never tested.',
        'We also looked at effusion cooling, which is normally used in jet engines and involves blowing air through small holes in the hot part itself. In simulation, 4 mm holes between the coils brought the peak temperature down from 232 °C to 153 °C.',
      ],
        fig: { type: 'photo', src: 'media/rotor.jpg', cap: 'The first rotor, fresh out of the CNC mill.', alt: 'A hand holding a machined aluminum disc with curved blades and small holes' } },
      { h: 'Experimental measurements', p: [
        'With 1 A through the 30-turn board and no airflow, the hottest thermocouple settled at 114 °C. At 2,000 rpm it settled at 91 °C, and at 3,000 rpm it was down to 68 °C. Averaged over three thermocouples spaced evenly from the center of the PCB, a 3,000 rpm rotor took the board from 87 °C to 47 °C.',
        'So the spinning rotor did cool the board by a significant margin. We did not get to quantify how much of this was due to the blades and holes, since we were unable to compare multiple rotor designs.',
      ],
        fig: { type: 'plot', cap: 'Temperature at the middle of the coils, with 1 A DC through the 30-turn coils.', x: [0, 310], xu: 's', xdp: 0, y: [0, 140], yu: '\u00b0C', mark: [0, 300], traces: [['3,000 rpm', [0, 310, [21.7, 29, 36.1, 42.3, 48, 51.8, 55.2, 58.1, 60.9, 63.1, 65.3, 66.7, 67.2, 67.7, 67.9, 67.9, 68.1, 68.4, 68.7, 68.8, 69, 69.2, 69.4, 69.7, 69.6, 69.3, 69, 68.7, 68.4, 68.3, 68.1, 68.2]]], ['2,000 rpm', [0, 310, [21.7, 29, 36.7, 45.9, 52.1, 57.9, 63.2, 68, 71.9, 75.1, 78.1, 80.3, 82.3, 84, 85.3, 86.5, 87.7, 88.7, 89.6, 90.3, 90.9, 91.4, 91.7, 92, 92.3, 92.4, 92.4, 92.4, 92.5, 92.5, 92.7, 92.6]]], ['Still air', [0, 310, [21.7, 29, 38, 48, 56.9, 62.6, 68.9, 74.4, 79.4, 83.7, 87.6, 90.9, 93.4, 95.9, 98, 99.8, 101.4, 102.9, 104.4, 105.3, 106.4, 107.2, 108, 108.6, 109.3, 109.9, 110.3, 110.8, 111.1, 111.5, 111.8, 112.2]]]] } },
      { h: 'The safety shield', p: [
        'If something came off the rotor, it would leave sideways, so the testbench runs inside a three-sided box of thin polycarbonate held together with angle brackets. The ends are open to avoid choking the airflow.',
        'Above 3,000 rpm, the whole testbench started to move, and the vibration shook the shield out of position. A shield that wobbles does not inspire confidence, and even at low speeds we would only stand along the axis of the testbench to minimize the risk of being hit by anything flying off.',
      ],
        fig: { type: 'photo', src: 'media/shield.jpg', cap: 'The testbench under its mighty shield.', alt: 'Testbench on a wooden floor under a box made of clear plastic sheets' } },
      { h: 'Lessons learned', p: [
        'The 80/20 rail was a mistake. It let us slide everything along the shaft, which we turned out not to need, and gave us no repeatable way to line things up across it. I ended up shimming the bearing blocks with a stack of printer paper. If I were to make another testbench like this, I would use an optical breadboard or fixture plate to ensure alignment.',
        'The stator mount also needed to be much stiffer. The gap to the rotor was only a little over 1 mm, and the board could wobble enough to worry about, which is why we only ever ran one rotor at a time. Beyond that, I’d use a proper spindle motor and balance the rotors properly before trying to go any faster.',
      ],
        fig: { type: 'photo', src: 'media/bench-wiring.jpg', cap: 'The full setup, with highly-optimized cable management.', alt: 'View from above of the testbench with its microcontrollers, thermocouple boards, speed controller and a tangle of wires' } },
    ] },

  lens: {
    lead: 'Commonlands sells small camera lenses. Many of them are made by third-party vendors, so each batch has to be inspected when it arrives. For some tests, there was no procedure and no equipment when I started, and developing them was a large part of my job.',
    facts: [['Role', 'Optical engineering intern'], ['Dates', 'Jun 2024 to Jun 2025'], ['Lenses', 'M12 and C-mount'], ['Tests', 'Stray light, temperature limits, routine quality checks'], ['Tools', 'Matlab, Arduino, Raspberry Pi, Zemax'], ['Drawings', 'More than 250 part numbers']],
    parts: [
      { h: 'Inconsistent spec definitions', p: [
        'Lens vendors take great liberties with how they define their specs. Two datasheets can list the same number and mean different things by it, which makes it difficult to compare lenses or to be confident in a lens’s performance before it arrives. For a lot of these specs, we had to decide what we meant by them before we could measure them.',
        'Commonlands was also a fairly small start-up, so the rigs had to be built with as little custom hardware as possible. Most of them were made from what we already had on site, with off-the-shelf parts to fill in the gaps.',
      ] },
      { h: 'Stray light', p: [
        'If you point a camera near a bright light, some of that light bounces around inside the lens and ends up where it shouldn’t. To measure this, you need a bright, collimated beam, a dark room, and a way to take pictures at the same angles every time.',
        'I designed an enclosure from 80/20 rail and custom sheet metal panels, and lined it with neoprene fabric to minimize internal reflections. Inside, the camera sits on a rotating mount controlled by an Arduino, so that two lenses can be compared at exactly the same angles. Stray-light tests would normally be conducted in a dark room, but since we needed results before we had access to a new space, I made the design fit on a coffee table.',
      ],
        fig: { type: 'photo', src: 'media/stray-light.jpg', cap: 'Image from a real stray-light test: everything apart from the bright spot is the lens misbehaving.', alt: 'A bright point of light on black, with rays and small colored ghosts spreading out from it' } },
      { h: 'Temperature limits', one: true, p: [
        'Automotive-grade lenses have to work over a wide range of temperatures. Vendors will quote an operating range and a storage range, but they rarely say how blurry the image was allowed to get before they called it a failure.',
        'I developed an automated test for this with an Arduino, a Raspberry Pi, and some custom nylon camera fixtures. The lens sits in an environmental chamber and looks out a window at a sharpness target. I didn’t trust the chamber’s own temperature reading, so there were thermocouples touching the lens barrel, and their readings were written onto each frame of the video. A lens reached its limit when its sharpness (MTF) fell below a set percentage of its room temperature value. I also only used automotive-grade cameras for this test, in order to ensure that only the lens was experiencing temperature effects.',
      ] },
      { h: 'Quality control', one: true, p: [
        'For other routine quality checks, I put together rigs that test M12 and C-mount lenses automatically, along with Matlab apps to run the tests and present the results in an easy-to-read form. I also made universal camera mounts out of heat-resistant nylon that doesn’t reflect much light, so that the same fixture could be used from one test to the next.',
        'Some of the lenses belonged to competitors. I took those apart, measured them, and modeled the elements in Zemax in order to compare them against ours fairly. I also measured dozens of samples in order to determine their dimensional tolerances and compare them with our own manufacturing practices.',
      ] },
      { h: 'Mechanical drawings', p: [
        'I updated the engineering drawing for almost every lens in the catalog, totaling more than 250 part numbers. Much of the information had to be verified or added along the way. Most of those drawings are still public on the Commonlands website.',
      ] },
    ] },

  lumitron: {
    lead: 'Lumitron makes X-rays by colliding a laser with a beam of electrons, which gives a narrow, tunable range of energies instead of the broad spread you get from an X-ray tube. I interned there twice; the first time I worked on the RF components that accelerate the electrons, and the second time I worked with the laser team.',
    facts: [['Roles', 'RF process engineering intern, then electrical engineering intern'], ['Dates', 'Feb to Sep 2022 <br>Jun to Sep 2023'], ['Vacuum', 'Minimum pressure cut by two orders of magnitude'], ['Alignment', 'Within 10 microns for 24 hours'], ['Lab model', '22,000 square feet']],
    parts: [
      { h: 'High-tech dishwashing', one: true, p: [
        'The electron beam travels through an ultra-high vacuum, and at those pressures even a fingerprint is a serious problem. I ran the ultrasonic cleaning room, where hundreds of waveguides and other RF parts went before they were allowed anywhere near the beamline. I also helped prepare and program the hydrogen furnaces used to braze the waveguides together, and performed leak checking and metrology on the completed assemblies.',
        'The cleaning procedures needed work, so I rewrote all of them and trained other employees and interns to follow the new ones. After these changes were made, the minimum pressure in the beamline dropped by two orders of magnitude.',
      ] },
      { h: 'Laser auto-alignment', p: [
        'Laser beams wander as the optics and the room around them warm up and cool down. I calibrated and integrated a ThorLabs auto-aligner, a closed-loop system that measures where the beam is landing and corrects it. It was designed for use with CW lasers, but with some tuning, it held our pulsed beam within 10 microns of its target for 24 hours.',
      ] },
      { h: 'Networked irises', p: [
        'I programmed an Arduino to drive two servos on a pair of custom motorized irises, so that they could be adjusted from anywhere on the lab’s intranet instead of by hand at the laser table, saving time and lowering the risk of introducing contaminants to sensitive equipment.',
      ] },
      { h: 'Laser safety', p: [
        'These were class 4 lasers, so safety around the exposed beam was critical. I helped design and build light-tight enclosures for them, along with an interlock system for a new laser room that shut things down if someone opened the wrong door.',
      ] },
      { h: 'Facility organization', p: [
        'I modeled the 22,000-square-foot facility and all of the equipment in it in SolidWorks. We used the model, along with input from the people working there, to improve the layout of the lab. This change in layout was intended to prepare the company to shift from pure R&D to commercial production.',
      ] },
    ] },

  hrl: {
    lead: 'The quantum program at HRL had a lot of exotic RF components that needed to be measured at cryogenic temperatures. A network analyzer won’t fit (or work) in the cryostat, so there is always a long chain of cables and fixtures between it and the part you care about. My job was mostly to remove everything in that chain from the measurement and to compare what was left with simulations.',
    facts: [['Role', 'RF/EM research scientist'], ['Dates', 'Jun 2025 to Apr 2026'], ['Methods', 'TRL, SOLT, and 2x-thru calibration, IEEE P370'], ['Tools', 'Python, Ansys HFSS, Keysight ADS, CST Studio Suite'], ['Devices', 'High-frequency substrates used as interconnects']],
    parts: [
      { h: 'Isolating the DUT', p: [
        'Removing the fixture from a measurement is called de-embedding, and there are many standardized ways of doing it. They all depend on having the right calibration hardware at specific places in the signal chain. I implemented several of them in Python for multi-port measurements, including TRL, SOLT, and 2x-thru, following IEEE P370 standards.',
      ] },
      { h: 'Calibration standard limits', one: true, p: [
        'For some of our devices, the necessary custom calibration hardware would have taken more than a year to get approved. For others, it couldn’t have been built at all. The temperature change exacerbated the issue, as a 50 Ω load standard is only 50 Ω in a specific temperature range, and several of the standard methods rely on the accuracy of that load’s impedance.',
        'For one device with an unusual topology, I developed a new de-embedding algorithm that improved our de-embedded measurements without the standards that were hardest to make, including the load. I derived the math, wrote it in Python, and checked it with Keysight ADS simulations and some simple hardware tests.',
      ] },
      { h: 'Verifying circuit parameters', p: [
        'I also worked on data-fitting code that determines the necessary lumped-element-circuit values to recreate a given S-parameter curve. To apply to the largest number of possible DUTs without too many unique user inputs, this required global optimization and some basic machine learning algorithms. This allowed us to see how the parameters of components changed with temperature, bringing us one step closer to accurate models of our devices in their intended operating environment.',
      ] },
      { h: 'Cryogenic measurements', p: [
        'Aside from the software, I wrote test procedures for cryogenic measurements, revised them to reduce noise and improve repeatability, and designed schematics for calibration boards meant to be used at temperature.',
      ] },
    ] },

  sweeper: {
    lead: '“Can’t Help Myself” is an artwork by Sun Yuan and Peng Yu in which an industrial robot spends its waning life sweeping a puddle of red fluid back toward itself. For a robot kinematics course, my team of seven built a desktop version we called ASRA, the Autonomous Sweeping Robotic Arm. My contribution was mostly in the kinematics and the design.',
    facts: [['Course', 'MAE C263A, UCLA, Fall 2026'], ['Team', 'Can’t Help Ourselves'], ['Joints', 'Four: a rotating base and three parallel pitch joints'], ['Servos', 'Dynamixel MX-28AR'], ['Structure', '3D-printed PLA'], ['Maximum reach', '282 mm'], ['Torque FOS', '2.0 at the shoulder']],
    parts: [
      { h: 'The arm', p: [
        'The base turns the whole arm, while the other three joints all bend in the same vertical plane. This isn’t enough mobility for general use, but it is sufficient for sweeping things straight toward the base, which is ASRA’s sole purpose.',
        'The model below is repeating the six pulls from our final report, sped up three times. The joint angles are solved in your browser as it goes, using the equations from the next section.',
      ],
        fig: MODELS.asra },
      { h: 'Inverse kinematics', p: [
        'With our four joints, we can change four parameters: where the edge of the blade goes in three dimensions, and what angle it approaches from. Finding the joint angles that get it there is an inverse kinematics problem, and for this arm it can be solved exactly rather than numerically.',
        'There are up to four solutions for any target. The base can face it or turn its back and lean over, and in each case the elbow can bend either way. The joints can only turn 90° in each direction, which eliminates at least two of the four options. The controller picks the remaining option closest to the current pose, so the elbow never flips over in the middle of a stroke.',
      ],
        fig: { type: 'plot', cap: 'Servo angles over six pulls, solved by the same code controlling the model above.', x: [0, 54.5], xu: 's', y: [-90, 90], yu: '\u00b0', mark: [0, 8.4], traces: [['Elbow', t => ASRA.servo(t)[2]], ['Shoulder', t => ASRA.servo(t)[1]], ['Wrist', t => ASRA.servo(t)[3]], ['Base', t => ASRA.servo(t)[0]]] } },
      { h: 'Singularities', p: [
        'There are two conditions in which the arm loses a direction of motion. One is when the elbow is completely straight, and the other is when the blade tip is on the base joint’s z-axis, where turning the base no longer moves the blade anywhere.',
        'The arm’s home position, with every link vertical, is one of these singular poses. It gets away with this by moving the joints directly whenever it leaves or returns home, instead of trying to make the blade follow a path. During the sweep itself it stays well clear of both.',
      ],
        fig: { type: 'video', src: 'media/asra-render.mp4', poster: 'media/asra-render.jpg', cap: 'A Blender animation of the arm sweeping up red fluid.', alt: 'Rendered video of a black robot arm pulling red fluid across a table' } },
      { h: 'Range limits', one: true, p: [
        'With the blade held upright, the arm can only touch the table between 146 and 190 mm from its base. For a robot whose only purpose is sweeping, 44 mm is not much floor space. Letting the blade tilt improves range. Longer links, a lower shoulder or servos with more travel would help more, but we had shortened the links on purpose, in order to leave more torque in reserve at the shoulder.',
        'If I did it again, I’d start by deciding on a goal sweeping range and then select servos that could support it. I’d also add a joint to turn the blade, since the robot in the original art installation could do that and ours can’t.',
      ] },
      { h: 'The digital twin', p: [
        'My team also built a browser interface that models an active copy of the arm. Clicking a point on the table causes it to check the entire sweep path against the joint limits, and, if the point was reachable, then it moves the real servos. Having it early meant we could demo various motions without risking damage to our relatively fragile PLA hardware.',
        'We also used it to train a policy with reinforcement learning to push a small cube toward the base. In simulation it succeeded in 91% of 300 cases it hadn’t seen before. On the real arm we only had time for one video, so I don’t have performance numbers for it.',
      ],
        fig: { type: 'video', src: 'media/asra-cube.mp4', poster: 'media/asra-cube.jpg', cap: 'The real arm pushing a cube, controlled from the digital twin.', alt: 'Video of a black four-joint robot arm pushing a small cube across a yellow table' } },
    ] },

  mae3: {
    lead: 'MAE 3 ends in a robot competition, where each team has a limited amount of time to pick up and sort as many objects as it can. Our three-person team built Mecha-Bicep, a two-segment arm on a rotating base. I helped design the whole arm, but most of my time was spent on the gripper.',
    facts: [['Course', 'MAE 3, UC San Diego'], ['Team', 'Three people'], ['Reach', '21.5 inches'], ['Range', 'Shoulder 150°, elbow 310°, base 360°'], ['Heaviest lift', '280 g'], ['Best practice score', '255 points']],
    parts: [
      { h: 'The competition', p: [
        'The objects ranged from thin acrylic cards with a loop through them to a cue ball in an open box. Everyone worked from the same materials: acrylic sheets, rubber belts, PLA filament, and up to four independently controlled motors.',
        'Most of the objects were easier to rake in than to grab directly, so we optimized for reach and a gripper that behaves more like a claw. As the smallest team, our self-imposed success metric was whether we could consistently grab the cue ball, the heaviest object in the course, from its hard-to-reach box.',
      ],
        fig: { type: 'photo', src: 'media/mae3-robot.jpg', cap: 'Mecha-Bicep in the arena.', alt: 'A yellow and blue robot arm with long curved blue talons, bolted to a clear acrylic base' } },
      { h: 'The arm', p: [
        'Motors are heavy, and putting them out on the arm would require the arm to lift them. All of ours sit on the base plate, except for one integrated into the gripper. The shoulder is driven directly through spur gears, and the elbow is driven through a toothed belt that runs up the lower segment.',
        'The base is pinned to the arena floor at its center, and a small wheel with a rubber tire drives it around in a circle through a friction-drive system, giving Mecha-Bicep a full 360° of rotation about the vertical axis.',
      ],
        fig: MODELS.mae3 },
      { h: 'The gripper', p: [
        'Two upper talons are fixed, and three lower ones swing up between them. The lower talons are pressed onto an aluminum rod along with a gear, allowing a single geared motor to move all three together. The curve allows the gripper to rake objects in from high shelves, and the points can skewer anything with a hole in it.',
        'It sits at the far end of the arm, so it had to be light. The core of the gripper didn’t need much rigidity to work properly, so I made it a single 3D-printed piece with minimal infill. The motor was kept as far back as possible to minimize its moment arm from the elbow joint.',
      ],
        fig: MODELS.gripper },
      { h: 'A snap-fit axle', p: [
        'The rod with the lower talons on it has to be affixed to the core after everything has already been pressed onto it. I designed the housing with a thin printed arm that bends out of the way as the rod is inserted and then snaps closed behind it, so the gear on the rod is exactly where it needs to be without having to fidget with small bolts threaded directly into PLA.',
        'We were short on time, so I added some backup bolt holes in the print in case the snap-fit couldn’t retain the rod under load, or in case it broke during assembly. Luckily, it was stiff enough to handle the maximum load expected in the competition without fracturing during insertion, so those bolt holes are purely vestigial.',
      ],
        fig: { type: 'photo', src: 'media/snap-fit.jpg', cap: 'Section view of the snap-fit. The round part is the rod.', alt: 'Cutaway view of a printed housing with a flexible arm holding a round rod in place' } },
      { h: 'Close enough', p: [
        'Our team’s analysis said the arm would lift 520 g, but in reality it could only lift 280 g. The analysis assumed no friction, perfectly aligned gears, motors working perfectly in phase, and every part being a single point of mass, none of which was true. The arm was still strong enough to lift the heaviest object, so this only reduced our factor of safety.',
      ] },
    ] },

  drone: {
    lead: '',
    facts: [],
    parts: [
      { h: 'Drone swarms', p: [
        'Current drone technology often hinges on direct control from an operator in a remote position. As machine learning improves, full autonomy will become more common. For certain applications, the cost of individual drones must be minimized, as the number of drones required per deployment will be exceptionally high. In these situations, it will likely make the most sense to have the ML reasoning distributed among the drones, so that the swarm can quickly make decisions as a whole.',
        'In order for a distributed ML model to function, communication between “nodes,” in this case drones, must have both a high bitrate and low downtime. RF communications are limited in their maximum bitrate due to their relatively low frequency, and they are also vulnerable to jamming. Optical communications, on the other hand, can achieve bitrates in the range of Gbps, and they are resistant to jamming. A free-space optical communication platform could therefore be the ideal communication method for the autonomous drone swarms of the future.',
      ] },
      { h: 'Dynamic alignment', p: [
        'Because drones in a swarm will be moving at high, unpredictable speeds relative to each other, the laser transceivers must be capable of rapid, highly-repetitive motion without failure. Additionally, to maintain stable communication, the alignment method must be fast and accurate.',
        'Even for static applications, the history of FSO communications is filled with companies which were unable to solve problems with alignment and atmospheric attenuation. Further details on our proposed solution to these problems will be made public later in development.',
      ] },
    ] },

  lab: {
    lead: 'I source broken or outdated lab equipment and computers, mostly from universities and surplus auctions, get it working again, and resell it. The documentation is usually lost to time, so a lot of the work is figuring out how the thing was supposed to work in the first place.',
    facts: [['Since', 'February 2022'], ['Sources', 'University labs and surplus auctions'], ['Equipment', 'RF, optical, PLC, digital, and mixed-signal']],
    parts: [
      { h: 'Finding it', p: [
        'Universities and research labs regularly clear out high-quality equipment that still has a lot of life left in it. I source mine directly from academic labs or at surplus auctions. The best finds are SGI or Sun Microsystems computers, as demand is strong and the hardware is usually in working order.',
        'Pictured here is my most terrifying find: a COMPex excimer laser. This particular model weighed 550 lbs and used krypton fluoride as its lasing medium. As I lacked the right equipment to cool the laser (or run it safely at all), I was tragically unable to determine if it worked, and it ended up being scrapped.',
      ],
        fig: { type: 'photo', src: 'media/compex.jpg', cap: 'A COMPex excimer laser, sitting sideways on a dolly while I push it.', alt: 'A man pushing a large orange laser across a concrete floor' } },
      { h: 'Fixing it', p: [
        'I’ve repaired RF, optical, and mixed-signal systems, usually without much in the way of a service manual. After working out what a circuit is supposed to do, it’s mostly a matter of test equipment and a solder reflow station.',
        'The problems with these devices are often deceptively simple. A single battery replacement has saved a DMM, a handheld GE PLC controller, and even a SunBlade 1500.',
      ] },
    ] },

  ucha: {
    lead: 'Helping run a student housing cooperative with 400 members and 20 permanent employees by performing member outreach, negotiating employee contracts, and overseeing renovations by in-house repairmen and third-party contractors.',
    facts: [['Role', 'Board member'], ['Term', 'Fall 2026 appointment'], ['Responsibilities', 'Renovations, safety, and contracts']],
    parts: [
      { h: 'Renovations', p: [
        'UCHA owns three buildings, all of which were built from the 1930s to 1970s. As one of the few engineers to serve on the board, I used my background to inspect the buildings and pursue preventative maintenance policies to ensure the co-op’s buildings will survive for many more decades without needing major repairs.',
      ] },
      { h: 'Employee management', one: true, p: [
        'I led contract negotiations on behalf of the board, including drafting the agreement, and arrived at terms that both sides were happy with.',
        'To protect the safety of members, we also created standardized complaint forms to document conflicts and other incidents. This gave the board a written record to work from, so that personnel decisions could be based on an established pattern of behavior. When the record showed that a problem hadn’t been resolved in a timely manner, I persuaded the board to act.',
      ] },
    ] },

  surge: {
    lead: 'I worked as a CAD designer for a woodworking firm that designs and builds bespoke furniture and cabinetry. I owned the whole process from start to finish, taking measurements of the customer’s house, discussing their desired style and specifications, and creating the models and g-code used to cut and assemble everything in-house from raw materials.',
    facts: [['Role', 'CAD designer'], ['Properties', 'Residential, commercial, and industrial'], ['Software', 'CabinetVision']],
    parts: [
      { h: 'A style for each customer', one: true, p: [
        'I worked with customers directly and developed a design style to match each one’s taste. Some sent drawings and inspo images, while others provided verbal descriptions of what they wanted.',
        'One of the biggest challenges of this job was helping customers visualize the planned furniture as it would actually appear in real life. 3D models often accentuate minor asymmetries and distort visual scale due to their orthographic views not matching the way a human eye actually sees the world. Our clients wanted perfection, but that feeling of everything in a room being “just right” cannot be created through numerically optimizing dimensions on a screen. A measurably-symmetric room may feel asymmetric in person, and vice versa.',
        'I spoke personally with every client, building their trust in me while I improved my understanding of their tastes, so that when those qualitative compromises had to be decided, they knew my recommendations were made with intention and deep thought. I am happy to say that none regretted taking my advice when the final product was installed.',
      ] },
      { h: 'Designed to be made here', p: [
        'We cut every panel and assembled every piece in-house from my designs, so each one was drawn with manufacturing in mind. Visual perfection requires shockingly tight tolerances, so everything in the design had to be right the first time; otherwise, we might have to restart the entire fabrication process to provide the client with the finished product they deserved.',
      ] },
    ] },
};
