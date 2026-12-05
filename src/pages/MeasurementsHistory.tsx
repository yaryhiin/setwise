import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Pencil,
  Plus,
  Trash2,
  EllipsisVertical,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import styles from "../styles/modules/LogsHistory.module.scss";

import type {
  MeasurementLogDB,
  MeasurementTypeDB,
} from "../types/measurements";
import type { PreferredMeasurementUnit } from "../types/profile";

import LoadingScreen from "../components/LoadingScreen";
import ExecuteModal from "../components/modals/ExecuteModal";
import ManageLogModal from "../components/modals/ManageLogModal";
import InfoModal from "../components/modals/InfoModal";

import {
  createMeasurementLog,
  getMeasurementsHistory,
  getMeasurementTypes,
  updateMeasurementLog,
  deleteMeasurementLog,
  createMeasurementType,
  updateMeasurementType,
  archiveMeasurementType,
} from "../services/measurements";
import {
  formatDate,
  formatHeaderDate,
  formatDateForInput,
  formatValueBasedOnUnit,
} from "../utils/utils";

import { useOutsideClick } from "../hooks/useOutsideClick";
import { useAsyncAction } from "../hooks/useAsyncAction";

type MeasurementsHistoryProps = {
  unit: PreferredMeasurementUnit;
};

const MeasurementsHistory = ({ unit }: MeasurementsHistoryProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { run, state } = useAsyncAction();

  const menuRef = useRef<HTMLDivElement>(null);
  const [showOptions, setShowOptions] = useState(false);

  const [loading, setLoading] = useState(true);
  const [groupedMeasurementsData, setGroupedMeasurementsData] =
    useState<Partial<Record<string, MeasurementLogDB[]>> | null>(null);
  const [measurementsData, setMeasurementsData] = useState<
    MeasurementLogDB[] | null
  >(null);
  const [measurementsTypes, setMeasurementsTypes] = useState<
    MeasurementTypeDB[] | null
  >(null);
  const [chosenLogId, setChosenLogId] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    async function getLogs() {
      setLoading(true);
      try {
        const logs = await getMeasurementsHistory();
        const types = await getMeasurementTypes();
        if (logs) {
          const sortedLogs = logs
            .sort(
              (a: MeasurementLogDB, b: MeasurementLogDB) =>
                new Date(b.measured_at).getTime() -
                new Date(a.measured_at).getTime(),
            )
            .map((log) => ({
              ...log,
              value_cm: formatValueBasedOnUnit(log.value_cm, unit),
            }));
          setMeasurementsData(sortedLogs);
          setGroupedMeasurementsData(
            Object.groupBy(sortedLogs, (log) => log.measured_at.split("T")[0]),
          );
        }
        if (types) setMeasurementsTypes(types);
      } catch (error) {
        console.error("Error getting measurements data:", error);
      } finally {
        setLoading(false);
      }
    }

    getLogs();
  }, []);

  useOutsideClick(menuRef, showOptions, () => {
    setShowOptions(false);
  });

  async function handleCreateLog(date: string, value: number, typeId?: string) {
    if (!typeId) return;
    await run("saving", async () => {
      const newLog = await createMeasurementLog([
        { value_cm: value, measured_at: date, measurement_type_id: typeId },
      ]);
      if (newLog) {
        const sortedLogs = measurementsData
          ? [
              ...measurementsData,
              {
                ...newLog[0],
                value_cm: formatValueBasedOnUnit(newLog[0].value_cm, unit),
              },
            ].sort(
              (a: MeasurementLogDB, b: MeasurementLogDB) =>
                new Date(b.measured_at).getTime() -
                new Date(a.measured_at).getTime(),
            )
          : [newLog[0]];
        setMeasurementsData(sortedLogs);
        setGroupedMeasurementsData(
          Object.groupBy(sortedLogs, (log) => log.measured_at.split("T")[0]),
        );
        setShowAddModal(false);
      }
    });
  }

  async function handleDeleteLog() {
    if (chosenLogId === "") return;
    await run("deleting", async () => {
      const deletedLog = await deleteMeasurementLog(chosenLogId);
      if (deletedLog) {
        const sortedLogs = measurementsData
          ? measurementsData
              .filter((data) => data.id !== chosenLogId)
              .sort(
                (a: MeasurementLogDB, b: MeasurementLogDB) =>
                  new Date(b.measured_at).getTime() -
                  new Date(a.measured_at).getTime(),
              )
          : null;
        setMeasurementsData(sortedLogs);
        if (sortedLogs)
          setGroupedMeasurementsData(
            Object.groupBy(sortedLogs, (log) => log.measured_at.split("T")[0]),
          );
        else setGroupedMeasurementsData(null);
        setChosenLogId("");
        setShowDeleteModal(false);
      }
    });
  }

  async function handleEditLog(date: string, value: number, typeId?: string) {
    if (!typeId) return;
    if (chosenLogId === "") return;
    await run("saving", async () => {
      const updatedLog = await updateMeasurementLog(
        { value_cm: value, measured_at: date, measurement_type_id: typeId },
        chosenLogId,
      );

      if (updatedLog) {
        const sortedLogs = measurementsData
          ? measurementsData
              .map((log) =>
                log.id === updatedLog.id
                  ? {
                      ...updatedLog,
                      value_cm: formatValueBasedOnUnit(
                        updatedLog.value_cm,
                        unit,
                      ),
                    }
                  : log,
              )
              .sort(
                (a: MeasurementLogDB, b: MeasurementLogDB) =>
                  new Date(b.measured_at).getTime() -
                  new Date(a.measured_at).getTime(),
              )
          : [updatedLog];
        setMeasurementsData(sortedLogs);
        setGroupedMeasurementsData(
          Object.groupBy(sortedLogs, (log) => log.measured_at.split("T")[0]),
        );
        setChosenLogId("");
        setShowEditModal(false);
      }
    });
  }

  async function handleCreateMeasurementType(name: string) {
    await run("saving", async () => {
      const createdType = await createMeasurementType(name);
      if (createdType)
        setMeasurementsTypes((prev) =>
          prev ? [...prev, createdType] : [createdType],
        );
    });
  }

  async function handleUpdateMeasurementType(id: string, name: string) {
    await run("saving", async () => {
      const updatedType = await updateMeasurementType(id, name);
      if (updatedType) {
        setMeasurementsTypes((prev) =>
          prev
            ? prev.map((type) => (type.id === id ? { ...type, name } : type))
            : null,
        );
      }
    });
  }

  async function handleArchiveMeasurementType(id: string) {
    await run("deleting", async () => {
      const deletedType = await archiveMeasurementType(id);
      if (deletedType) {
        setMeasurementsTypes((prev) =>
          prev ? prev.filter((type) => type.id !== id) : null,
        );
      }
    });
  }

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <div className={styles.mainContainer}>
      <div className={styles.header}>
        <ArrowLeft
          className={styles.backBtn}
          onClick={() => navigate("/progress")}
        />
        <h2 className={styles.title}>{t("label.measurement")}</h2>
        <button
          className={styles.addBtn}
          onClick={() => {
            setShowAddModal(true);
          }}
        >
          <Plus />
        </button>
      </div>
      {groupedMeasurementsData &&
      measurementsData &&
      measurementsData.length > 0 ? (
        <div className={styles.measurementLogs}>
          {Object.entries(groupedMeasurementsData).map(([date, logs]) => (
            <div key={date} className={styles.measurementLog}>
              <p className={styles.measurementDate}>{formatHeaderDate(date)}</p>
              <table className={styles.logsTable}>
                <thead>
                  <tr>
                    <th>{t("history.date")} </th>
                    <th>{t("history.type")} </th>
                    <th>{t("history.measurement")} </th>
                    <th>{t("history.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs &&
                    logs.map((log) => (
                      <tr key={log.id}>
                        <td>{formatDate(log.measured_at)}</td>
                        <td>
                          {
                            measurementsTypes?.find(
                              (type) => type.id === log.measurement_type_id,
                            )?.name
                          }
                        </td>
                        <td>
                          {log.value_cm} {t(`units.${unit}`)}
                        </td>
                        <td>
                          <div className="exerciseMenuWrapper">
                            {showOptions && chosenLogId === log.id ? (
                              <div ref={menuRef} className="exerciseMenu">
                                <button
                                  onClick={() => {
                                    setShowEditModal(true);
                                    setChosenLogId(log.id);
                                    setShowOptions(false);
                                  }}
                                >
                                  <Pencil size={15} />
                                  {t("common.edit")}
                                </button>
                                <button
                                  onClick={() => {
                                    setShowDeleteModal(true);
                                    setChosenLogId(log.id);
                                    setShowOptions(false);
                                  }}
                                >
                                  <Trash2 size={15} />
                                  {t("common.delete")}
                                </button>
                              </div>
                            ) : (
                              <button
                                className="accessBtn"
                                onClick={() => {
                                  setShowOptions(true);
                                  setChosenLogId(log.id);
                                }}
                              >
                                <EllipsisVertical size={20} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ) : (
        //
        <div className={styles.emptyState}>
          <h3>{t("history.emptyState.title")}</h3>
          <p>{t("history.emptyState.description")}</p>
        </div>
      )}
      {showDeleteModal && (
        <ExecuteModal
          text={t("modal.delete.log")}
          btnText={t("common.delete")}
          onClose={() => {
            setShowDeleteModal(false);
            setChosenLogId("");
          }}
          onConfirm={handleDeleteLog}
        />
      )}
      {showAddModal && (
        <ManageLogModal
          unit={unit}
          type=""
          measurementTypes={measurementsTypes}
          onSave={handleCreateLog}
          onClose={() => setShowAddModal(false)}
          onAddType={handleCreateMeasurementType}
          onArchiveType={handleArchiveMeasurementType}
          onUpdateType={handleUpdateMeasurementType}
        />
      )}
      {showEditModal && (
        <ManageLogModal
          unit={unit}
          type={
            measurementsData?.find((log) => log.id === chosenLogId)
              ?.measurement_type_id
          }
          onArchiveType={handleArchiveMeasurementType}
          onUpdateType={handleUpdateMeasurementType}
          measurementTypes={measurementsTypes}
          onSave={handleEditLog}
          onClose={() => {
            setShowEditModal(false);
            setChosenLogId("");
          }}
          onAddType={handleCreateMeasurementType}
          log={{
            date: formatDateForInput(
              measurementsData?.find((log) => log.id === chosenLogId)
                ?.measured_at ?? "",
            ),
            value:
              measurementsData?.find((log) => log.id === chosenLogId)
                ?.value_cm ?? 0,
          }}
        />
      )}
      <InfoModal state={state} />
    </div>
  );
};

export default MeasurementsHistory;
