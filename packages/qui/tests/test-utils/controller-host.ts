import type {
  ReactiveController,
  ReactiveControllerHost,
} from "../../src/components/shared/controllers/reactive-controller";

/** Minimal `ReactiveControllerHost` for unit tests. */
export interface TestControllerHost extends ReactiveControllerHost {
  readonly controllers: Set<ReactiveController>;
  readonly updateCount: number;
  /** Runs a lifecycle hook on every registered controller, like a real host. */
  run: (hook: keyof ReactiveController) => void;
}

/** Pass an element when the controller needs a real DOM node. */
export function createTestControllerHost(hostElement?: HTMLElement): TestControllerHost {
  const controllers = new Set<ReactiveController>();
  let updateCount = 0;

  return {
    hostElement: hostElement ?? ({} as HTMLElement),
    controllers,
    get updateCount(): number {
      return updateCount;
    },
    addController(controller: ReactiveController): void {
      controllers.add(controller);
    },
    requestUpdate(): void {
      updateCount += 1;
    },
    run(hook): void {
      for (const controller of controllers) {
        controller[hook]?.();
      }
    },
  };
}
