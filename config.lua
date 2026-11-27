Config = {}

Config.command = 'steerlink' -- <- This is the command name
Config.toggleKey = 'F7'

Config.notices = true -- <- Small indicators (aka notifications)
Config.accent = '#ffe600' -- <- Accent color used on UIs

-- Pick wheel / pedal pictures automatically from the connected hardware
-- (Moza R3, R5, R9, R12, R16, R21, Logitech G29, G923). Players can also
-- pick their base by hand. When false everyone gets the neutral pictures
-- and the "Look" options are hidden.
Config.hardwarePresets = true

Config.features = {
    buttonMapping = true,  -- Players can bind wheel buttons to vehicle actions (horn, lights, ...).
    profiles = true,   -- Players can keep several named profiles and switch between them.
    gearbox = true,     -- Manual gearbox (sequential paddles / H-pattern shifter).
    directSteering = true, -- Experimental
}

Config.excludedClasses = { 14, 15, 16, 21 } -- those vehicles are excluded
-- class numbers:
--  0 Compacts   1 Sedans    2 SUVs       3 Coupes        4 Muscle
--  5 Sports Classics        6 Sports     7 Super         8 Motorcycles
--  9 Off-road  10 Industrial 11 Utility  12 Vans        13 Cycles
-- 14 Boats     15 Helicopters 16 Planes  17 Service     18 Emergency
-- 19 Military  20 Commercial 21 Trains   22 Open Wheel


-- dont touch if not confident
Config.defaults = {
    rotation = 900,       -- wheel operating range in degrees (on-screen wheel only)
    lock = 1.0,           -- share of the rotation that reaches full steering lock (0.1 - 1.0)
    sensitivity = 1.0,    -- steering curve, 1.0 is linear (0.5 - 2.0)
    deadzone = 0.02,      -- centre deadzone (0.0 - 0.25)
    smoothing = 0,        -- steering smoothing in milliseconds (0 - 200)

    pedalDeadzone = 0.03, -- deadzone at the top of every pedal (0.0 - 0.3)
    pedalSensitivity = 1.0,
}


Config.direct = {
    ratio = 12,
    minRatio = 6,
    maxRatio = 24,
    excludedClasses = { 8, 13 },
}

Config.gearbox = {
    maxGear = 7,
    excludedClasses = { 8, 13, 14, 15, 16, 21 },
}

Config.maxProfiles = 8
Config.disabledActions = {}
Config.actions = {
}
