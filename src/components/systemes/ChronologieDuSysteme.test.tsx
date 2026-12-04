import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => undefined }));
const lecture = vi.hoisted(() => ({ periodesDuSystemeEnCache: vi.fn() }));
vi.mock("@/lib/db/chronologieEnCache", () => lecture);

import { ChronologieDuSysteme } from "./ChronologieDuSysteme";

beforeEach(() => {
  lecture.periodesDuSystemeEnCache.mockReset();
});

describe("ChronologieDuSysteme", () => {
  it("lit les périodes du système demandé et les montre île par île", async () => {
    lecture.periodesDuSystemeEnCache.mockResolvedValue({
      luLe: "2027-09-12T16:00:00.000Z",
      periodes: [
        { ile: "martinique", source: "meteo-france", niveau: "rouge", systemeId: "al052027", debut: "2027-09-10T12:00:00.000Z", fin: null },
      ],
    });

    render(await ChronologieDuSysteme({ langue: "fr", id: "al052027" }));

    expect(lecture.periodesDuSystemeEnCache).toHaveBeenCalledWith("al052027");
    expect(screen.getByRole("list", { name: "Martinique" })).toHaveTextContent("Vigilance rouge");
    expect(screen.getByText(/Historique lu le 12 septembre à 12 h 00/)).toBeInTheDocument();
  });

  it("une base illisible n'empêche pas la fiche : l'historique est dit indisponible", async () => {
    lecture.periodesDuSystemeEnCache.mockRejectedValue(new Error("connexion refusée"));

    render(await ChronologieDuSysteme({ langue: "fr", id: "al052027" }));

    expect(screen.getByText("L'historique des alertes est momentanément indisponible.")).toBeInTheDocument();
  });
});
