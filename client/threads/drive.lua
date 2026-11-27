local GetGameTimer = GetGameTimer
local running = false

function startDrive()
    if running then return end
    running = true

    CreateThread(function()
        while driving and not panelOpen and GetGameTimer() - lastInput < 400 do
            local veh = vehicle
            if enabled and next(suspended) == nil and info.linked then
                applySteer(veh)
                if not gearboxTick(veh) then applyPedals(throttle, brake) end
                applyHeld()
            else
                gearboxRelease()
            end
            Wait(0)
        end

        gearboxRelease()
        running = false
    end)
end
