local excluded = {}
for _, c in ipairs(Config.excludedClasses or {}) do excluded[c] = true end

CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local veh = GetVehiclePedIsIn(ped, false)
        local now = veh ~= 0
            and not IsVehicleSeatFree(veh, -1)
            and GetPedInVehicleSeat(veh, -1) == ped
            and not excluded[GetVehicleClass(veh)]

        if not now then veh = 0 end

        if veh ~= vehicle then
            gearboxRelease()
            vehicle = veh
        end

        if now ~= driving then
            driving = now
            if not now then releaseHeld() end
            send('drive', now)
        end

        Wait(500)
    end
end)
