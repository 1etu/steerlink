local SetControlNormal = SetControlNormal

local steerLift = 0.25
local pedalLift = 0.25

local directOff = {}
for _, c in ipairs(Config.direct.excludedClasses or {}) do directOff[c] = true end

local lock = { veh = 0, deg = 0.0, ok = false }
local ctl = { veh = 0, gain = 430.0, fix = 1.0, last = 0.0, bias = 0.0 }
local DRIVE = 6.0
local RAD = 57.29578

function clamp(v, lo, hi)
    return v < lo and lo or v > hi and hi or v
end

function lift(v, k)
    if v > 0 then return k + (1 - k) * v end
    return (1 - k) * v - k
end

local function steerLock(veh)
    if lock.veh ~= veh then
        lock.veh = veh
        lock.deg = GetVehicleHandlingFloat(veh, 'CHandlingData', 'fSteeringLock')
        lock.ok = lock.deg > 1.0 and not directOff[GetVehicleClass(veh)]
    end
    return lock.ok and lock.deg or nil
end

local function reduction(veh, s)
    local v = GetEntitySpeed(veh)
    local r = v > 5.0 and 1.0 / (1.0 + 0.075 * (v - 5.0)) or 1.0

    if math.abs(s) > 2.0 then
        local a, b = GetVehicleWheelSteeringAngle(veh, 0), GetVehicleWheelSteeringAngle(veh, 1)
        local inner = (math.abs(a) > math.abs(b) and a or b) * RAD / s
        if inner > 0.1 and inner < 1.1 then
            ctl.fix = clamp(ctl.fix + (inner / r - ctl.fix) * 0.2, 0.7, 1.3)
        end
    end
    return r * ctl.fix
end

local function directSteer(veh)
    if not info.direct or not NetworkHasControlOfEntity(veh) then return false end
    local deg = steerLock(veh)
    if not deg then return false end

    if ctl.veh ~= veh then
        ctl.veh = veh
        ctl.gain = 430.0
        ctl.fix = 1.0
        ctl.last = 0.0
        ctl.bias = 0.0
    end

    local s = GetVehicleSteeringAngle(veh)
    if math.abs(s - ctl.last) < 0.1 and math.abs(ctl.bias) > 0.003 and math.abs(s) < deg - 1.0 then
        local g = s / ctl.bias
        if g > 50.0 and g < 3000.0 then ctl.gain = ctl.gain + (g - ctl.gain) * 0.2 end
    end
    ctl.last = s

    local target = clamp(-angle / info.ratio / reduction(veh, s), -deg, deg)
    ctl.bias = clamp((s + (target - s) * DRIVE) / ctl.gain, -1.0, 1.0)

    DisableControlAction(0, 59, true)
    DisableControlAction(0, 63, true)
    DisableControlAction(0, 64, true)
    SetVehicleSteerBias(veh, ctl.bias)
    return true
end

function applySteer(veh)
    if directSteer(veh) then return end
    if steer == 0 then return end
    SetControlNormal(0, 59, lift(steer, steerLift))
end

function applyPedals(t, b)
    if t > 0 then SetControlNormal(0, 71, lift(t, pedalLift)) end
    if b > 0 then SetControlNormal(0, 72, lift(b, pedalLift)) end
end

function pedal(control, v)
    if v > 0 then SetControlNormal(0, control, lift(v, pedalLift)) end
end

function isActive()
    return info.linked and enabled and driving and not panelOpen
        and next(suspended) == nil
        and GetGameTimer() - lastInput < 400
end

function sendTelemetry(veh)
end
