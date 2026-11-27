local function str(v, n)
    return type(v) == 'string' and v:sub(1, n) or nil
end

function updateInfo(d)
    local wasLinked = info.linked
    local wasProfile = info.profile
    local mode = info.gearMode

    info.linked = d.linked == true
    info.device = str(d.device, 80)
    info.model = str(d.model, 40)
    info.profile = str(d.profile, 40)
    info.direct = d.direct == true and Config.features.directSteering
    info.ratio = type(d.ratio) == 'number' and clamp(d.ratio, Config.direct.minRatio, Config.direct.maxRatio) or Config.direct.ratio
    info.gearMode = gearboxSupported() and (d.gearMode == 'sequential' or d.gearMode == 'hpattern') and d.gearMode or 'auto'
    info.clutchShift = d.clutchShift == true

    if info.gearMode ~= mode then gearboxRelease() end
    if info.linked ~= wasLinked then
        TriggerEvent(info.linked and 'steerlink:linked' or 'steerlink:unlinked', info.device)
    end
    if info.profile and info.profile ~= wasProfile then
        TriggerEvent('steerlink:profile', info.profile)
    end
end

function setEnabled(state)
    state = state == true
    if state == enabled then return enabled end

    enabled = state
    SetResourceKvp('enabled', state and 'on' or 'off')
    if not state then
        releaseHeld()
        gearboxRelease()
    end

    send('enabled', state)
    notice(state and 'Wheel input on' or 'Wheel input off')
    TriggerEvent('steerlink:enabled', state)
    return state
end

CreateThread(function()
    enabled = GetResourceKvpString('enabled') ~= 'off'
    buildActions()
end)

exports('IsLinked', function()
    return info.linked
end)

exports('IsEnabled', function()
    return enabled
end)

exports('SetEnabled', function(state)
    return setEnabled(state ~= false)
end)

exports('IsActive', function()
    return isActive()
end)

exports('GetInput', function()
    return {
        steer = steer,
        angle = angle,
        throttle = throttle,
        brake = brake,
        clutch = clutch,
        gear = currentGear(),
    }
end)

exports('GetDevice', function()
    if not info.linked then return nil end
    return { name = info.device, model = info.model }
end)

exports('GetProfile', function()
    return info.profile
end)

exports('Suspend', function(state)
    local owner = GetInvokingResource() or GetCurrentResourceName()
    suspended[owner] = state ~= false or nil
    if suspended[owner] then
        releaseHeld()
        gearboxRelease()
    end
end)

exports('AddAction', function(id, label)
    return addotheractions(GetInvokingResource() or GetCurrentResourceName(), id, label)
end)

exports('OpenSettings', function()
    openPanel()
end)

AddEventHandler('onResourceStop', function(name)
    if name == GetCurrentResourceName() then return end
    suspended[name] = nil
    dropotheractions(name)
end)
