local external = {}

local function setIndicator(want)
    local veh = vehicle
    if veh == 0 then return end

    local state = GetVehicleIndicatorLights(veh) == want and 0 or want
    SetVehicleIndicatorLights(veh, 1, state == 1 or state == 3)
    SetVehicleIndicatorLights(veh, 0, state == 2 or state == 3)
end

local allactionslist = {
    { id = 'horn', label = 'Horn', group = 'driving', control = 86 },
    { id = 'handbrake', label = 'Handbrake', group = 'driving', control = 76 },
    { id = 'headlights', label = 'Headlights', group = 'driving', control = 74 },
    { id = 'lookBehind', label = 'Look behind', group = 'driving', control = 79 },
    { id = 'exitVehicle', label = 'Exit vehicle', group = 'driving', control = 75 },

    { id = 'indicatorLeft', label = 'Left indicator', group = 'lights', press = function() setIndicator(1) end },
    { id = 'indicatorRight', label = 'Right indicator', group = 'lights', press = function() setIndicator(2) end },
    { id = 'hazards', label = 'Hazard lights', group = 'lights', press = function() setIndicator(3) end },

    { id = 'camera', label = 'Change camera', group = 'camera', control = 0 },
    { id = 'cinematicCamera', label = 'Cinematic camera', group = 'camera', control = 80 },
    { id = 'radioWheel', label = 'Radio wheel', group = 'camera', control = 85 },
    { id = 'radioNext', label = 'Next station', group = 'camera', control = 81 },
    { id = 'radioPrevious', label = 'Previous station', group = 'camera', control = 82 },

    { id = 'toggleWheel', label = 'Wheel input on / off', group = 'steerlink', always = true, press = function() setEnabled(not enabled) end },
    { id = 'openSettings', label = 'Open Steerlink', group = 'steerlink', always = true, press = function() openPanel() end },
}

local function gearActions(out)
    if not Config.features.gearbox then return end

    out[#out + 1] = { id = 'shiftUp', label = 'Shift up', group = 'gearbox', press = function() shiftGear(1) end }
    out[#out + 1] = { id = 'shiftDown', label = 'Shift down', group = 'gearbox', press = function() shiftGear(-1) end }
    for g = 1, Config.gearbox.maxGear do
        out[#out + 1] = { id = 'gear' .. g, label = 'Gear ' .. g, group = 'gearbox', gear = g }
    end
    out[#out + 1] = { id = 'reverse', label = 'Reverse', group = 'gearbox', gear = 0 }
end

function buildActions()
    local off = {}
    for _, id in ipairs(Config.disabledActions or {}) do off[id] = true end

    local out = {}
    for _, a in ipairs(allactionslist) do if not off[a.id] then out[#out + 1] = a end end
    gearActions(out)

    for _, c in ipairs(Config.actions or {}) do
        if type(c.id) == 'string' and type(c.command) == 'string' and not off[c.id] then
            out[#out + 1] = { id = c.id, label = c.label or c.id, group = 'server', command = c.command, release = c.release }
        end
    end

    for _, e in ipairs(external) do
        out[#out + 1] = { id = e.id, label = e.label, group = 'server', owner = e.owner }
    end

    Actions = out
    ActionIndex = {}
    for i, a in ipairs(out) do ActionIndex[a.id] = i end
end

function actionList()
    local out = {}
    for i, a in ipairs(Actions) do
        out[i] = { id = a.id, label = a.label, group = a.group }
    end
    return out
end

local function fire(a, down)
    if a.owner then
        TriggerEvent('steerlink:action', a.id, down)
        return
    end

    if a.command then
        if down then ExecuteCommand(a.command)
        elseif type(a.release) == 'string' then ExecuteCommand(a.release) end
        return
    end

    if down and type(a.press) == 'function' then a.press() end
end

function setHeld(list)
    local live = enabled and next(suspended) == nil
    local now = {}
    for _, i in ipairs(list) do
        local a = Actions[math.tointeger(i) or 0]
        if a and (live or a.always) then now[a.id] = a end
    end

    for id, a in pairs(now) do
        if not held[id] then fire(a, true) end
    end
    for id, a in pairs(held) do
        if not now[id] then fire(a, false) end
    end

    held = now
end

function releaseHeld()
    setHeld({})
    --print("held: release")
end

function applyHeld()
    for _, a in pairs(held) do
        if a.control then SetControlNormal(0, a.control, 1.0) end
    end
end

function addotheractions(owner, id, label)
    if type(id) ~= 'string' or id == '' or #id > 48 then return false end
    for _, a in ipairs(Actions) do
        if a.id == id and a.owner ~= owner then return false end
    end

    for i = #external, 1, -1 do
        if external[i].id == id then table.remove(external, i) end
    end
    external[#external + 1] = { id = id, label = type(label) == 'string' and label:sub(1, 40) or id, owner = owner }

    buildActions()
    send('actions', actionList())
    return true
end

function dropotheractions(owner)
    local hit = false
    for i = #external, 1, -1 do
        if external[i].owner == owner then
            table.remove(external, i)
            hit = true
        end
    end
    if not hit then return end
    --print("others dropped")
    releaseHeld()
    buildActions()
    send('actions', actionList())
end
