local MANUAL_MODE = 0x337EF33DA3DDB990

local build = GetGameBuildNumber()
local supported = Config.features.gearbox and build >= 3095

local excluded = {}
for _, c in ipairs(Config.gearbox.excludedClasses or {}) do excluded[c] = true end

local box = { veh = 0, top = 0, force = 0.0, lastFwd = 1, cut = false, cutAt = 0, limiter = false }
local target = 1

local function refresh(veh)
    if GetVehicleModKit(veh) ~= 0 then SetVehicleModKit(veh, 0) end
    SetVehicleMod(veh, 11, GetVehicleMod(veh, 11), false)
end

local function setCut(veh, on, now)
    if on == box.cut and (not on or now - box.cutAt < 500) then return end
    box.cut = on
    box.cutAt = now
    SetVehicleHandlingFloat(veh, 'CHandlingData', 'fInitialDriveForce', on and 0.0 or box.force)
    refresh(veh)
end

local function eligible(veh)
    if excluded[GetVehicleClass(veh)] or GetVehicleHighGear(veh) <= 1 then return false end
    if build >= 3258 and GetIsVehicleElectric(GetEntityModel(veh)) then return false end
    return true
end

local function acquire(veh)
    if box.veh == veh then return true end
    gearboxRelease()
    if not eligible(veh) or not NetworkHasControlOfEntity(veh) then return false end

    box.veh = veh
    box.top = GetVehicleHighGear(veh)
    box.force = GetVehicleHandlingFloat(veh, 'CHandlingData', 'fInitialDriveForce')
    box.lastFwd = 1
    box.cut = false
    box.limiter = false
    target = info.gearMode == 'hpattern' and 0 or 1

    Citizen.InvokeNative(MANUAL_MODE, veh, true)
    SetVehicleCurrentGear(veh, 1)
    TriggerEvent('steerlink:gear', target)
    return true
end

function gearboxRelease()
    local veh = box.veh
    box.veh = 0
    if veh == 0 or not DoesEntityExist(veh) then return end

    SetVehicleHandlingFloat(veh, 'CHandlingData', 'fInitialDriveForce', box.force)
    refresh(veh)
    Citizen.InvokeNative(MANUAL_MODE, veh, false)
end

local function setTarget(g)
    if g == target then return end
    target = g
    TriggerEvent('steerlink:gear', g)
end

function shiftGear(d)
    if box.veh == 0 or info.gearMode ~= 'sequential' then return end
    if info.clutchShift and clutch < 0.8 then return end

    local g = clamp(target + d, -1, box.top)
    if g == -1 and GetEntitySpeed(box.veh) > 1.5 then g = 0 end
    setTarget(g)
end

local function hTarget()
    local want = 0
    for g = 1, Config.gearbox.maxGear do
        if held['gear' .. g] then want = g end
    end
    if held.reverse then want = -1 end
    if want > box.top then want = 0 end
    if want ~= 0 and want ~= target and info.clutchShift and clutch < 0.8 then return 0 end
    return want
end

local function brakePedal(speed, b)
    if b <= 0 then return end
    if speed > 0.5 then pedal(72, b)
    elseif speed < -0.5 then pedal(71, b)
    else SetControlNormal(0, 76, 1.0) end
end

function gearboxTick(veh)
    if not supported or info.gearMode == 'auto' then
        if box.veh ~= 0 then gearboxRelease() end
        return false
    end
    if not acquire(veh) then return false end

    if info.gearMode == 'hpattern' then setTarget(hTarget()) end

    local now = GetGameTimer()
    local g = target
    if g > 0 then box.lastFwd = g end

    local byte = g == -1 and 0 or (g > 0 and g or box.lastFwd)
    if GetVehicleCurrentGear(veh) ~= byte then SetVehicleCurrentGear(veh, byte) end
    SetVehicleNextGear(veh, byte)

    local cut = g == 0 or clutch > 0.6
    setCut(veh, cut, now)

    local speed = GetEntitySpeedVector(veh, true).y
    local rpm = GetVehicleCurrentRpm(veh)

    if cut then
        local want = 0.2 + throttle * 0.8
        SetVehicleCurrentRpm(veh, rpm + (want - rpm) * (want > rpm and 0.12 or 0.05))
        brakePedal(speed, brake)
        return true
    end

    if rpm >= 0.99 then box.limiter = true elseif rpm < 0.95 then box.limiter = false end

    if g == -1 then
        if not box.limiter then pedal(72, throttle) end
        if brake > 0 and speed < -2.0 then pedal(71, brake)
        elseif brake > 0 then SetControlNormal(0, 76, 1.0) end
        return true
    end

    if not box.limiter then pedal(71, throttle) end
    brakePedal(speed, brake)
    return true
end

function currentGear()
    if box.veh ~= 0 then return target end
    if vehicle == 0 then return nil end
    local g = GetVehicleCurrentGear(vehicle)
    if g == 0 then return -1 end
    return g
end

function gearboxSupported()
    return supported
end

AddEventHandler('onResourceStop', function(name)
    if name == GetCurrentResourceName() then gearboxRelease() end
end)
