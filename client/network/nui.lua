local ready, queue = false, {}

local function clamp(v, lo, hi)
    return v < lo and lo or v > hi and hi or v
end

local function num(v, lo, hi)
    return type(v) == 'number' and v == v and clamp(v, lo, hi) or 0.0
end

function send(action, data)
    local msg = { action = action, data = data }
    if not ready then queue[#queue + 1] = msg return end
    SendNUIMessage(msg)
end

function notice(text)
    if Config.notices then send('notice', text) end
end

function openPanel()
    if panelOpen then return end
    panelOpen = true
    releaseHeld()
    SetNuiFocus(true, true)
    send('panel', true)
end

function closePanel()
    if not panelOpen then return end
    panelOpen = false
    SetNuiFocus(false, false)
    send('panel', false)
end

local function storeKey(k)
    if type(k) ~= 'string' or #k > 300 then return false end
    return k == 'meta' or k:sub(1, 4) == 'dev:' or k:sub(1, 5) == 'prof:'
end

local function readStore()
    local out = {}
    for _, prefix in ipairs({ 'dev:', 'prof:', 'meta' }) do
        local h = StartFindKvp(prefix)
        if h ~= -1 then
            local key = FindKvp(h)
            while key do
                if storeKey(key) then out[key] = GetResourceKvpString(key) end
                key = FindKvp(h)
            end
            EndFindKvp(h)
        end
    end
    return out
end

local function clientConfig()
    local f = Config.features
    return {
        version = GetResourceMetadata(GetCurrentResourceName(), 'version', 0),
        accent = Config.accent,
        presets = Config.hardwarePresets,
        features = {
            buttonMapping = f.buttonMapping,
            profiles = f.profiles,
            gearbox = gearboxSupported(),
            directSteering = f.directSteering,
        },
        defaults = Config.defaults,
        direct = { ratio = Config.direct.ratio, min = Config.direct.minRatio, max = Config.direct.maxRatio },
        maxGear = Config.gearbox.maxGear,
        maxProfiles = Config.maxProfiles,
        toggleKey = Config.toggleKey,
    }
end

RegisterNUICallback('ready', function(_, cb)
    cb({ config = clientConfig(), actions = actionList(), store = readStore(), enabled = enabled })

    ready = true
    for i = 1, #queue do SendNUIMessage(queue[i]) end
    queue = {}
end)

RegisterNUICallback('input', function(d, cb)
    cb({})
    if type(d) ~= 'table' then return end

    steer = num(d.s, -1.0, 1.0)
    angle = num(d.a, -1800.0, 1800.0)
    throttle = num(d.t, 0.0, 1.0)
    brake = num(d.b, 0.0, 1.0)
    clutch = num(d.c, 0.0, 1.0)
    lastInput = GetGameTimer()

    if panelOpen then return end
    setHeld(type(d.h) == 'table' and d.h or {})
    if driving then startDrive() end
end)

RegisterNUICallback('store', function(d, cb)
    cb({})
    if type(d) ~= 'table' or not storeKey(d.k) then return end

    if type(d.v) ~= 'string' then
        DeleteResourceKvp(d.k)
        return
    end
    if #d.v > 16384 then return end
    SetResourceKvp(d.k, d.v)
end)

RegisterNUICallback('state', function(d, cb)
    cb({})
    if type(d) ~= 'table' then return end
    updateInfo(d)
end)

RegisterNUICallback('toggle', function(_, cb)
    cb({ enabled = setEnabled(not enabled) })
end)

RegisterNUICallback('close', function(_, cb)
    cb({})
    closePanel()
end)
